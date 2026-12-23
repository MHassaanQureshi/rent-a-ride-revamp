import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";
import User from "@/models/user";
import { getProviderExpiredDocuments, getVehicleExpiredDocuments } from "@/lib/documentExpiry";
import { NextResponse } from "next/server";
import { MARKETPLACE_CONFIG } from "@/lib/marketplaceConfig";
import { connectDataBase } from "./db";
import { apiError, isValidObjectId } from "./api";
import {
  BOOKING_STATUSES,
  NON_BLOCKING_STATUSES,
  canTransitionStatus,
  computeOverdueDays,
  escapeRegex,
  getReturnDueAt,
  normalizeBookingStatus,
  parseDateOnly,
} from "./constants";

export async function queryVehicles(searchParams: URLSearchParams) {
  const vehicletype = searchParams.get("vehicletype")?.trim().toLowerCase();
  const fueltype = searchParams.get("fueltype")?.trim();
  const city = searchParams.get("city")?.trim();
  const minprice = searchParams.get("minprice");
  const maxprice = searchParams.get("maxprice");
  const q = searchParams.get("q")?.trim();
  const sortParam = searchParams.get("sort")?.trim();
  const fromParam = searchParams.get("from")?.trim();
  const toParam = searchParams.get("to")?.trim();
  const driveMode = searchParams.get("driveMode")?.trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 50) || 50));

  const filter: Record<string, unknown> = { isSuspended: { $ne: true } };

  if (vehicletype && vehicletype !== "all" && ["car", "bike", "pickup"].includes(vehicletype)) {
    filter.Vehicletype = vehicletype;
  }

  if (fueltype && fueltype.toLowerCase() !== "all") {
    filter.fuel_type = { $regex: new RegExp(`^${escapeRegex(fueltype)}$`, "i") };
  }

  if (city && city.toLowerCase() !== "all") {
    const escapedCity = escapeRegex(city);
    filter.$and = [
      ...(Array.isArray(filter.$and) ? filter.$and : []),
      {
        $or: [
          { city: { $regex: new RegExp(`^${escapedCity}$`, "i") } },
          { address: { $regex: escapedCity, $options: "i" } },
        ],
      },
    ];
  }

  if (minprice || maxprice) {
    const priceFilter: Record<string, number> = {};
    if (minprice !== null && minprice !== "" && !Number.isNaN(Number(minprice))) {
      priceFilter.$gte = Number(minprice);
    }
    if (maxprice !== null && maxprice !== "" && !Number.isNaN(Number(maxprice))) {
      priceFilter.$lte = Number(maxprice);
    }
    if (Object.keys(priceFilter).length > 0) {
      filter.price = priceFilter;
    }
  }

  if (q) {
    const escaped = escapeRegex(q);
    filter.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { model: { $regex: escaped, $options: "i" } },
      { color: { $regex: escaped, $options: "i" } },
      { city: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } },
    ];
  }

  if (driveMode === "self_drive") {
    filter.$and = [
      ...(Array.isArray(filter.$and) ? filter.$and : []),
      { $or: [{ driverMode: "self_drive" }, { driverMode: "both" }] },
    ];
  } else if (driveMode === "with_driver") {
    filter.$and = [
      ...(Array.isArray(filter.$and) ? filter.$and : []),
      { $or: [{ driverMode: "with_driver" }, { driverMode: "both" }] },
    ];
  }

  const fromDate = parseDateOnly(fromParam);
  const toDate = parseDateOnly(toParam);
  if (fromDate && toDate && toDate >= fromDate) {
    const overlappingBookings = await bookings
      .find({
        Delivery_status: { $nin: NON_BLOCKING_STATUSES },
        startDate: { $lte: toDate },
        endDate: { $gte: fromDate },
      })
      .select("Vehicle_id")
      .lean();

    const blockedIds = overlappingBookings.map((b) => b.Vehicle_id);
    if (blockedIds.length > 0) {
      filter._id = { $nin: blockedIds };
    }
    const dates: string[] = [];
    const cursor = new Date(fromDate);
    while (cursor <= toDate) {
      dates.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`);
      cursor.setDate(cursor.getDate() + 1);
    }
    if (dates.length) {
      filter.blockedDates = { $nin: dates };
    }
    filter.availability = { $ne: "No" };
  }

  let sortOption: Record<string, 1 | -1> = { featured: -1, createdAt: -1 };
  if (sortParam === "price_asc") sortOption = { price: 1 };
  else if (sortParam === "price_desc") sortOption = { price: -1 };
  else if (sortParam === "newest") sortOption = { createdAt: -1 };

  const candidates = await Vehicle.find(filter)
    .sort(sortOption)
    .skip((page - 1) * limit)
    .limit(limit * 3)
    .lean();

  const providerIds = Array.from(
    new Set(candidates.map((vehicle: any) => vehicle.provider_id?.toString()).filter(Boolean))
  );
  const providers = providerIds.length
    ? await User.find({ _id: { $in: providerIds } })
        .select("verificationDocs suspended")
        .lean<any>()
    : [];
  const providerMap = new Map(providers.map((provider: any) => [provider._id.toString(), provider]));

  return candidates
    .filter((vehicle: any) => {
      if (vehicle.isSuspended) return false;
      if (getVehicleExpiredDocuments(vehicle).length) return false;
      const provider = providerMap.get(vehicle.provider_id?.toString());
      if (provider?.suspended) return false;
      if (getProviderExpiredDocuments(provider).length) return false;
      return true;
    })
    .slice(0, limit);
}

export interface BookingLike {
  _id: unknown;
  Delivery_status?: string;
  endDate?: Date | string;
  returnDueAt?: Date | string;
  returnedAt?: Date | string;
  overdueAt?: Date | string;
  overdueFlaggedAt?: Date | string;
  remainingBalanceStatus?: string;
}

/**
 * Checks Active / In Use bookings on read and persists "Overdue" if returnDueAt passed.
 * Maps any older legacy status strings to the canonical Clean Showroom status values.
 */
export async function syncOverdueAndEnrich<T extends BookingLike>(docs: T[]) {
  const now = new Date();
  const overdueIds: unknown[] = [];

  for (const doc of docs) {
    const norm = normalizeBookingStatus(doc.Delivery_status || BOOKING_STATUSES.WAITING_CONFIRMATION);
    doc.Delivery_status = norm;
    const due = doc.returnDueAt ? new Date(doc.returnDueAt) : doc.endDate ? getReturnDueAt(doc.endDate) : null;
    if (norm === BOOKING_STATUSES.ACTIVE && due && now.getTime() > due.getTime()) {
      doc.Delivery_status = BOOKING_STATUSES.OVERDUE;
      doc.overdueAt = now;
      doc.overdueFlaggedAt = now;
      if (!doc.returnDueAt) doc.returnDueAt = due;
      overdueIds.push(doc._id);
    }
  }

  if (overdueIds.length > 0) {
    await bookings.updateMany(
      { _id: { $in: overdueIds }, Delivery_status: BOOKING_STATUSES.ACTIVE },
      {
        $set: {
          Delivery_status: BOOKING_STATUSES.OVERDUE,
          overdueAt: now,
          overdueFlaggedAt: now,
        },
        $push: {
          statusHistory: {
            status: BOOKING_STATUSES.OVERDUE,
            at: now,
            by: "system",
            note: "Automatically marked Overdue after return due date passed.",
          },
        },
      }
    );
  }

  return docs.map((doc) => {
    const s = normalizeBookingStatus(doc.Delivery_status || BOOKING_STATUSES.WAITING_CONFIRMATION);
    const due = doc.returnDueAt ? new Date(doc.returnDueAt) : doc.endDate ? getReturnDueAt(doc.endDate) : null;
    const overdueDays =
      s === BOOKING_STATUSES.OVERDUE || doc.overdueAt || doc.overdueFlaggedAt
        ? computeOverdueDays(due, doc.returnedAt, now)
        : 0;
    const lateFeePreview =
      s === BOOKING_STATUSES.OVERDUE &&
      MARKETPLACE_CONFIG.lateFeePerDay !== null &&
      overdueDays > 0
        ? MARKETPLACE_CONFIG.lateFeePerDay * overdueDays
        : undefined;

    return {
      ...doc,
      Delivery_status: s,
      returnDueAt: doc.returnDueAt ?? (due ? due : undefined),
      overdueAt: doc.overdueAt ?? doc.overdueFlaggedAt,
      remainingBalanceStatus: doc.remainingBalanceStatus || "due",
      overdueDays,
      lateFeePreview,
    };
  });
}

export async function flagAllOverdueBookings() {
  const now = new Date();
  const candidates = await bookings
    .find({ Delivery_status: BOOKING_STATUSES.ACTIVE })
    .select("_id endDate returnDueAt")
    .lean<Array<{ _id: unknown; endDate?: Date; returnDueAt?: Date }>>();

  const toFlag = candidates
    .filter((b) => {
      const due = b.returnDueAt ? new Date(b.returnDueAt) : b.endDate ? getReturnDueAt(b.endDate) : null;
      return Boolean(due && now.getTime() > due.getTime());
    })
    .map((b) => b._id);

  if (toFlag.length === 0) return { flaggedCount: 0 };

  const result = await bookings.updateMany(
    { _id: { $in: toFlag }, Delivery_status: BOOKING_STATUSES.ACTIVE },
    {
      $set: {
        Delivery_status: BOOKING_STATUSES.OVERDUE,
        overdueAt: now,
        overdueFlaggedAt: now,
      },
      $push: {
        statusHistory: {
          status: BOOKING_STATUSES.OVERDUE,
          at: now,
          by: "system",
          note: "Automatically marked Overdue by scheduled check.",
        },
      },
    }
  );

  return { flaggedCount: result.modifiedCount || 0 };
}

export async function loadBookingWithAccess(
  id: string,
  sessionUser: { id: string; role: "user" | "provider" | "admin" | "superadmin" }
) {
  if (!isValidObjectId(id)) {
    return {
      doc: null,
      isRenter: false,
      isProviderOwner: false,
      response: apiError("INVALID_ID", "Invalid booking ID.", 400),
    };
  }

  await connectDataBase();
  const doc = await bookings.findById(id);
  if (!doc) {
    return {
      doc: null,
      isRenter: false,
      isProviderOwner: false,
      response: apiError("NOT_FOUND", "Booking not found.", 404),
    };
  }

  const isRenter = doc.user_id?.toString() === sessionUser.id;
  const isProviderOwner = doc.provider_id?.toString() === sessionUser.id;

  if (!isRenter && !isProviderOwner) {
    return {
      doc: null,
      isRenter: false,
      isProviderOwner: false,
      response: apiError("FORBIDDEN", "You do not have permission to modify this booking.", 403),
    };
  }

  // Keep overdue state synced on read before transition checks
  const norm = normalizeBookingStatus(doc.Delivery_status);
  if (norm === BOOKING_STATUSES.ACTIVE) {
    const due = doc.returnDueAt ? new Date(doc.returnDueAt) : doc.endDate ? getReturnDueAt(doc.endDate) : null;
    if (due && Date.now() > due.getTime()) {
      const now = new Date();
      doc.Delivery_status = BOOKING_STATUSES.OVERDUE;
      doc.overdueAt = now;
      doc.overdueFlaggedAt = now;
      if (!doc.returnDueAt) doc.returnDueAt = due;
      doc.statusHistory = [
        ...(doc.statusHistory || []),
        {
          status: BOOKING_STATUSES.OVERDUE,
          at: now,
          by: "system",
          note: "Automatically marked Overdue after return due date passed.",
        },
      ];
      await doc.save();
    }
  }

  return { doc, isRenter, isProviderOwner, response: null };
}

export async function updateBookingStatus(
  id: string,
  requestedStatus: string,
  sessionUser: { id: string; role: "user" | "provider" | "admin" | "superadmin" }
) {
  const { doc: existingBooking, isRenter, isProviderOwner, response } = await loadBookingWithAccess(
    id,
    sessionUser
  );
  if (response || !existingBooking) return response!;

  const normalizedNext = normalizeBookingStatus(requestedStatus);
  const currentNormalized = normalizeBookingStatus(existingBooking.Delivery_status);

  if (currentNormalized === normalizedNext) {
    return NextResponse.json({
      message: "Status is already up to date.",
      updatedBooking: existingBooking,
    });
  }

  let allowed = false;
  let actor: "renter" | "provider" | null = null;

  if (isProviderOwner && canTransitionStatus(currentNormalized, normalizedNext, "provider")) {
    allowed = true;
    actor = "provider";
  } else if (isRenter && canTransitionStatus(currentNormalized, normalizedNext, "renter")) {
    allowed = true;
    actor = "renter";
  }

  if (!allowed || !actor) {
    return apiError(
      "INVALID_TRANSITION",
      `Cannot change status from "${currentNormalized}" to "${normalizedNext}".`,
      409
    );
  }

  const now = new Date();

  if (normalizedNext === BOOKING_STATUSES.RECEIVED || normalizedNext === BOOKING_STATUSES.ACTIVE) {
    existingBooking.receivedAt = existingBooking.receivedAt || now;
    existingBooking.returnDueAt = existingBooking.returnDueAt || getReturnDueAt(existingBooking.endDate);
    existingBooking.remainingBalanceStatus = existingBooking.remainingBalanceStatus || "due";
    existingBooking.Delivery_status = BOOKING_STATUSES.ACTIVE;
    existingBooking.statusHistory = [
      ...(existingBooking.statusHistory || []),
      { status: BOOKING_STATUSES.RECEIVED, at: now, by: "customer", note: "Customer confirmed vehicle received." },
      { status: BOOKING_STATUSES.ACTIVE, at: now, by: "system", note: "Rental is now Active / In Use." },
    ];
  } else {
    existingBooking.Delivery_status = normalizedNext;
    if (normalizedNext === BOOKING_STATUSES.CANCELLED) {
      existingBooking.cancelledBy = actor;
    }
    existingBooking.statusHistory = [
      ...(existingBooking.statusHistory || []),
      { status: normalizedNext, at: now, by: actor === "renter" ? "customer" : "provider" },
    ];
  }

  await existingBooking.save();

  return NextResponse.json({
    message: "Status updated successfully",
    updatedBooking: existingBooking,
  });
}
