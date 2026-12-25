import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";
import {
  BOOKING_STATUSES,
  computeRentalDays,
  generateBookingNumber,
  parseDateOnly,
  rangesOverlap,
  toLocalDateString,
} from "@/lib/constants";
import { isValidObjectId } from "@/lib/api";
import {
  MAX_OPEN_REQUESTS,
  MAX_RENTAL_DAYS,
  MAX_SEARCH_RANGE_DAYS,
  REQUEST_WINDOW_MS,
  blockingBookingFilter,
  daysBetween,
  openRequestFilter,
} from "@/lib/bookingRules";
import { priceBooking } from "@/lib/pricing";
import { withVehicleLock } from "@/lib/vehicleLock";
import User from "@/models/user";
import { getProviderExpiredDocuments, getVehicleExpiredDocuments } from "@/lib/documentExpiry";

export interface AvailableVehicleResult {
  id: string;
  name: string;
  type: string;
  city: string;
  pricePerDay: number;
  days: number;
  total: number;
  image: string;
  detailUrl: string;
}

/** Errors a booking can fail with, and how to explain them. */
export const BOOKING_ERRORS: Record<string, { status: number; message: string }> = {
  OWN_VEHICLE: { status: 403, message: "You cannot book your own vehicle." },
  DATE_CONFLICT: { status: 409, message: "This vehicle is already booked or blocked for those dates." },
  UNAVAILABLE: { status: 409, message: "This vehicle is not available." },
  VEHICLE_DOCUMENT_EXPIRED: { status: 409, message: "This vehicle is unavailable because its documents expired." },
  PROVIDER_DOCUMENT_EXPIRED: { status: 409, message: "This provider is currently unavailable." },
  VEHICLE_NOT_FOUND: { status: 404, message: "Vehicle not found." },
  INVALID_VEHICLE: { status: 400, message: "Invalid vehicle." },
  INVALID_DATES: { status: 400, message: "Please choose valid dates." },
  OUTSIDE_WINDOW: { status: 400, message: "Those dates are outside this vehicle's availability." },
  RENTAL_TOO_LONG: { status: 400, message: `A booking can be at most ${MAX_RENTAL_DAYS} days.` },
  CONFIRMATION_USED: { status: 409, message: "This confirmation was already used." },
  TOO_MANY_REQUESTS: {
    status: 409,
    message: `You already have ${MAX_OPEN_REQUESTS} unpaid booking requests. Pay for or cancel one first.`,
  },
  VERIFICATION_REQUIRED: {
    status: 403,
    message: "Please get your CNIC and driving license verified in Profile before booking.",
  },
};

/** Checks the renter, not the vehicle. Throws a BOOKING_ERRORS code. */
export async function assertRenterCanBook(userId: string) {
  if (process.env.REQUIRE_RENTER_VERIFICATION === "true") {
    const renter = await User.findById(userId)
      .select("verificationStatus verificationDocs")
      .lean<any>();
    if (renter?.verificationStatus !== "verified" || getProviderExpiredDocuments(renter).length) {
      throw new Error("VERIFICATION_REQUIRED");
    }
  }
  if ((await bookings.countDocuments(openRequestFilter(userId))) >= MAX_OPEN_REQUESTS) {
    throw new Error("TOO_MANY_REQUESTS");
  }
}

function parseStrictDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const parsed = parseDateOnly(value);
  if (!parsed) return null;
  return parsed.getFullYear() === Number(match[1]) &&
    parsed.getMonth() === Number(match[2]) - 1 &&
    parsed.getDate() === Number(match[3])
    ? parsed
    : null;
}

export async function findAvailableVehicles({
  type,
  city,
  startDate,
  endDate,
  maxPricePerDay,
  query,
  nameQuery,
  driveMode,
}: {
  type?: string;
  city?: string;
  startDate?: string;
  endDate?: string;
  maxPricePerDay?: number;
  query?: string;
  nameQuery?: string;
  driveMode?: "self_drive" | "with_driver";
}) {
  await connectDataBase();
  const start = startDate ? parseStrictDate(startDate) : null;
  const end = endDate ? parseStrictDate(endDate) : null;
  if ((startDate && !start) || (endDate && !end) || (start && end && end < start)) {
    throw new Error("INVALID_DATES");
  }
  if (start && end && daysBetween(start, end) > MAX_SEARCH_RANGE_DAYS) throw new Error("INVALID_DATES");
  const today = parseDateOnly(new Date());
  if (start && today && start < today) throw new Error("INVALID_DATES");

  const filter: Record<string, unknown> = {
    availability: { $ne: "No" },
    isSuspended: { $ne: true },
  };
  if (type) filter.Vehicletype = type.toLowerCase();
  if (driveMode === "with_driver") {
    filter.$and = [
      ...(Array.isArray(filter.$and) ? filter.$and : []),
      { $or: [{ driverMode: "with_driver" }, { driverMode: "both" }] },
    ];
  }
  if (city) filter.city = { $regex: `^${city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" };
  if (typeof maxPricePerDay === "number" && Number.isFinite(maxPricePerDay)) {
    filter.price = { $lte: maxPricePerDay };
  }
  const searchQuery = query || nameQuery;
  if (searchQuery) {
    const escapedQuery = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: escapedQuery, $options: "i" } },
      { model: { $regex: escapedQuery, $options: "i" } },
    ];
  }

  const docs = await Vehicle.find(filter).limit(30).lean();
  const overlappingVehicleIds = new Set<string>();
  if (start && end && docs.length) {
    const overlapping = await bookings.find({
      Vehicle_id: { $in: docs.map((vehicle) => vehicle._id) },
      ...blockingBookingFilter(),
      startDate: { $lte: end },
      endDate: { $gte: start },
    }).select("Vehicle_id").lean();
    overlapping.forEach((booking: any) => overlappingVehicleIds.add(booking.Vehicle_id.toString()));
  }

  const candidates: AvailableVehicleResult[] = [];

  for (const vehicle of docs as Array<any>) {
    if (vehicle.isSuspended || getVehicleExpiredDocuments(vehicle).length) continue;
    const provider = await User.findById(vehicle.provider_id)
      .select("suspended verificationDocs")
      .lean<any>();
    if (provider?.suspended || getProviderExpiredDocuments(provider).length) continue;
    if (start && end) {
      let cursor = new Date(start);
      let blocked = false;
      while (cursor <= end) {
        const date = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
        if (Array.isArray(vehicle.blockedDates) && vehicle.blockedDates.includes(date)) blocked = true;
        cursor.setDate(cursor.getDate() + 1);
      }
      if (blocked) continue;
      const availFrom = parseDateOnly(vehicle.fromavailabilityDate);
      const availTo = parseDateOnly(vehicle.toavailabilityDate);
      if (availFrom && start < availFrom) continue;
      if (availTo && end > availTo) continue;
      if (overlappingVehicleIds.has(vehicle._id.toString())) continue;
    }

    const days = start && end ? computeRentalDays(start, end) : 1;
    const pricePerDay = Number(vehicle.price || 0);
    const total = priceBooking({ days, vehicle, driveMode }).totalprice;
    candidates.push({
      id: vehicle._id.toString(),
      name: vehicle.name,
      type: vehicle.Vehicletype,
      city: vehicle.city || "",
      pricePerDay,
      days,
      total,
      image: Array.isArray(vehicle.image) && vehicle.image[0] ? vehicle.image[0] : "",
      detailUrl: `/listing/${vehicle._id.toString()}`,
    });
  }

  return candidates.sort((a, b) => a.pricePerDay - b.pricePerDay).slice(0, 6);
}

export async function prepareBooking(
  vehicleId: string,
  startDate: string,
  endDate: string,
  driveMode: "self_drive" | "with_driver" = "self_drive"
) {
  await connectDataBase();
  if (!isValidObjectId(vehicleId)) throw new Error("INVALID_VEHICLE");
  const start = parseStrictDate(startDate);
  const end = parseStrictDate(endDate);
  if (!start || !end) throw new Error("INVALID_DATES");
  if (end < start) throw new Error("INVALID_DATES");
  if (daysBetween(start, end) > MAX_RENTAL_DAYS) throw new Error("RENTAL_TOO_LONG");
  const today = parseDateOnly(new Date());
  if (!today || start < today) throw new Error("INVALID_DATES");

  const vehicle = await Vehicle.findById(vehicleId).lean<any>();
  if (!vehicle) throw new Error("VEHICLE_NOT_FOUND");
  if (vehicle.availability === "No") throw new Error("UNAVAILABLE");
  if (vehicle.isSuspended) throw new Error("UNAVAILABLE");
  if (getVehicleExpiredDocuments(vehicle).length) throw new Error("VEHICLE_DOCUMENT_EXPIRED");
  const provider = await User.findById(vehicle.provider_id)
    .select("suspended verificationDocs")
    .lean<any>();
  if (provider?.suspended || getProviderExpiredDocuments(provider).length) {
    throw new Error("PROVIDER_DOCUMENT_EXPIRED");
  }

  const availFrom = parseDateOnly(vehicle.fromavailabilityDate);
  const availTo = parseDateOnly(vehicle.toavailabilityDate);
  if (availFrom && start < availFrom) throw new Error("OUTSIDE_WINDOW");
  if (availTo && end > availTo) throw new Error("OUTSIDE_WINDOW");
  let cursor = new Date(start);
  while (cursor <= end) {
    const date = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
    if (Array.isArray(vehicle.blockedDates) && vehicle.blockedDates.includes(date)) throw new Error("DATE_CONFLICT");
    cursor.setDate(cursor.getDate() + 1);
  }

  const existing = await bookings.find({
    Vehicle_id: vehicle._id,
    ...blockingBookingFilter(),
  }).select("startDate endDate").lean();
  const hasOverlap = existing.some((booking: any) => {
    const bookingStart = parseDateOnly(booking.startDate);
    const bookingEnd = parseDateOnly(booking.endDate);
    return bookingStart && bookingEnd && rangesOverlap(start, end, bookingStart, bookingEnd);
  });
  if (hasOverlap) throw new Error("DATE_CONFLICT");

  const days = computeRentalDays(start, end);
  const pricePerDay = Number(vehicle.price || 0);
  const price = priceBooking({ days, vehicle, driveMode });
  return {
    vehicle: {
      id: vehicle._id.toString(),
      name: vehicle.name,
      type: vehicle.Vehicletype,
      city: vehicle.city || "",
      pricePerDay,
      days,
      total: price.totalprice,
      image: Array.isArray(vehicle.image) && vehicle.image[0] ? vehicle.image[0] : "",
      detailUrl: `/listing/${vehicle._id.toString()}`,
    },
    startDate,
    endDate,
    days,
    total: price.totalprice,
    price,
  };
}

export async function createBookingForUser({
  userId,
  userName,
  userEmail,
  phone,
  address,
  vehicleId,
  startDate,
  endDate,
  paymentmethod,
  confirmationId,
  driveMode = "self_drive",
}: {
  userId: string;
  userName: string;
  userEmail: string;
  phone?: string;
  address?: string;
  vehicleId: string;
  startDate: string;
  endDate: string;
  paymentmethod: "Bank Transfer" | "Online Transfer";
  confirmationId?: string;
  driveMode?: "self_drive" | "with_driver";
}) {
  await connectDataBase();
  if (confirmationId) {
    const existingBooking = await bookings.findOne({ agentConfirmationId: confirmationId })
      .select("+agentConfirmationId")
      .lean<any>();
    if (existingBooking) {
      if (existingBooking.user_id.toString() !== userId) throw new Error("CONFIRMATION_USED");
      return {
        bookingId: existingBooking._id.toString(),
        bookingNumber: existingBooking.bookingNumber,
        status: existingBooking.Delivery_status,
        vehicleName: existingBooking.vehicle_name,
        startDate: toLocalDateString(existingBooking.startDate),
        endDate: toLocalDateString(existingBooking.endDate),
        total: Number(existingBooking.totalprice),
      };
    }
  }

  const vehicle = await Vehicle.findById(vehicleId).lean<any>();
  if (!vehicle) throw new Error("VEHICLE_NOT_FOUND");
  if (vehicle.provider_id.toString() === userId) throw new Error("OWN_VEHICLE");

  await assertRenterCanBook(userId);
  return withVehicleLock(vehicleId, async () => {
  const prepared = await prepareBooking(vehicleId, startDate, endDate, driveMode);
  const { price } = prepared;
  const totalprice = price.totalprice;
  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  if (!start || !end) throw new Error("INVALID_DATES");

  let newBooking;
  try {
    newBooking = await bookings.create({
      bookingNumber: generateBookingNumber(),
      name: userName,
      email: userEmail,
      phone: phone || "",
      address: address || "",
      vehicle_name: vehicle.name,
      Vehicle_id: vehicle._id,
      user_id: userId,
      provider_id: vehicle.provider_id,
      startDate: start,
      endDate: end,
      days: prepared.days,
      dailyRate: prepared.vehicle.pricePerDay,
      totalprice: totalprice,
      driveMode: price.driveMode,
      driverFeeTotal: price.driverFeeTotal,
      requestExpiresAt: new Date(Date.now() + REQUEST_WINDOW_MS),
      cancellationPolicySnapshot: vehicle.cancellationPolicy || "moderate",
      priceBreakdown: {
        rentalAmount: price.rentalAmount,
        driverFeeTotal: price.driverFeeTotal,
        platformFee: price.platformFee,
        providerFee: price.providerFee,
        securityDeposit: price.securityDeposit,
        totalToPay: price.totalToPay,
      },
      paymentmethod,
      Delivery_status: BOOKING_STATUSES.WAITING_CONFIRMATION,
      ...(confirmationId ? { agentConfirmationId: confirmationId } : {}),
    });
  } catch (error) {
    if (confirmationId && typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      const existingBooking = await bookings.findOne({ agentConfirmationId: confirmationId })
        .select("+agentConfirmationId")
        .lean<any>();
      if (existingBooking?.user_id.toString() === userId) {
        return {
          bookingId: existingBooking._id.toString(),
          bookingNumber: existingBooking.bookingNumber,
          status: existingBooking.Delivery_status,
          vehicleName: existingBooking.vehicle_name,
          startDate: toLocalDateString(existingBooking.startDate),
          endDate: toLocalDateString(existingBooking.endDate),
          total: Number(existingBooking.totalprice),
        };
      }
    }
    throw error;
  }

  await Vehicle.findByIdAndUpdate(vehicle._id, {
    $set: {
      bookedfromDate: start.toISOString(),
      bookedtillDate: end.toISOString(),
    },
  });

  return {
    bookingId: newBooking._id.toString(),
    bookingNumber: newBooking.bookingNumber,
    status: "Booked Waiting for Confirmation",
    vehicleName: vehicle.name,
    startDate,
    endDate,
    total: totalprice,
  };
  });
}
