import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";
import {
  BOOKING_STATUSES,
  NON_BLOCKING_STATUSES,
  computeRentalDays,
  generateBookingNumber,
  parseDateOnly,
  rangesOverlap,
} from "@/lib/constants";
import { isValidObjectId } from "@/lib/api";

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
}: {
  type?: string;
  city?: string;
  startDate?: string;
  endDate?: string;
  maxPricePerDay?: number;
  query?: string;
  nameQuery?: string;
}) {
  await connectDataBase();
  const start = startDate ? parseStrictDate(startDate) : null;
  const end = endDate ? parseStrictDate(endDate) : null;
  if ((startDate && !start) || (endDate && !end) || (start && end && end < start)) {
    throw new Error("INVALID_DATES");
  }
  const today = parseDateOnly(new Date());
  if (start && today && start < today) throw new Error("INVALID_DATES");

  const filter: Record<string, unknown> = { availability: { $ne: "No" } };
  if (type) filter.Vehicletype = type.toLowerCase();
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
      Delivery_status: { $nin: NON_BLOCKING_STATUSES },
      startDate: { $lte: end },
      endDate: { $gte: start },
    }).select("Vehicle_id").lean();
    overlapping.forEach((booking: any) => overlappingVehicleIds.add(booking.Vehicle_id.toString()));
  }

  const candidates: AvailableVehicleResult[] = [];

  for (const vehicle of docs as Array<any>) {
    if (start && end) {
      const availFrom = parseDateOnly(vehicle.fromavailabilityDate);
      const availTo = parseDateOnly(vehicle.toavailabilityDate);
      if (availFrom && start < availFrom) continue;
      if (availTo && end > availTo) continue;
      if (overlappingVehicleIds.has(vehicle._id.toString())) continue;
    }

    const days = start && end ? computeRentalDays(start, end) : 1;
    const pricePerDay = Number(vehicle.price || 0);
    candidates.push({
      id: vehicle._id.toString(),
      name: vehicle.name,
      type: vehicle.Vehicletype,
      city: vehicle.city || "",
      pricePerDay,
      days,
      total: days * pricePerDay,
      image: Array.isArray(vehicle.image) && vehicle.image[0] ? vehicle.image[0] : "",
      detailUrl: `/listing/${vehicle._id.toString()}`,
    });
  }

  return candidates.sort((a, b) => a.pricePerDay - b.pricePerDay).slice(0, 6);
}

export async function prepareBooking(vehicleId: string, startDate: string, endDate: string) {
  await connectDataBase();
  if (!isValidObjectId(vehicleId)) throw new Error("INVALID_VEHICLE");
  const start = parseStrictDate(startDate);
  const end = parseStrictDate(endDate);
  if (!start || !end) throw new Error("INVALID_DATES");
  if (end < start) throw new Error("INVALID_DATES");
  const today = parseDateOnly(new Date());
  if (!today || start < today) throw new Error("INVALID_DATES");

  const vehicle = await Vehicle.findById(vehicleId).lean<any>();
  if (!vehicle) throw new Error("VEHICLE_NOT_FOUND");
  if (vehicle.availability === "No") throw new Error("UNAVAILABLE");

  const availFrom = parseDateOnly(vehicle.fromavailabilityDate);
  const availTo = parseDateOnly(vehicle.toavailabilityDate);
  if (availFrom && start < availFrom) throw new Error("OUTSIDE_WINDOW");
  if (availTo && end > availTo) throw new Error("OUTSIDE_WINDOW");

  const existing = await bookings.find({
    Vehicle_id: vehicle._id,
    Delivery_status: { $nin: NON_BLOCKING_STATUSES },
  }).select("startDate endDate").lean();
  const hasOverlap = existing.some((booking: any) => {
    const bookingStart = parseDateOnly(booking.startDate);
    const bookingEnd = parseDateOnly(booking.endDate);
    return bookingStart && bookingEnd && rangesOverlap(start, end, bookingStart, bookingEnd);
  });
  if (hasOverlap) throw new Error("DATE_CONFLICT");

  const days = computeRentalDays(start, end);
  const pricePerDay = Number(vehicle.price || 0);
  return {
    vehicle: {
      id: vehicle._id.toString(),
      name: vehicle.name,
      type: vehicle.Vehicletype,
      city: vehicle.city || "",
      pricePerDay,
      days,
      total: days * pricePerDay,
      image: Array.isArray(vehicle.image) && vehicle.image[0] ? vehicle.image[0] : "",
      detailUrl: `/listing/${vehicle._id.toString()}`,
    },
    startDate,
    endDate,
    days,
    total: days * pricePerDay,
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
        startDate: new Date(existingBooking.startDate).toISOString().slice(0, 10),
        endDate: new Date(existingBooking.endDate).toISOString().slice(0, 10),
        total: Number(existingBooking.totalprice),
      };
    }
  }

  const vehicle = await Vehicle.findById(vehicleId).lean<any>();
  if (!vehicle) throw new Error("VEHICLE_NOT_FOUND");
  if (vehicle.provider_id.toString() === userId) throw new Error("OWN_VEHICLE");

  const prepared = await prepareBooking(vehicleId, startDate, endDate);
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
      totalprice: prepared.total,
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
          startDate: new Date(existingBooking.startDate).toISOString().slice(0, 10),
          endDate: new Date(existingBooking.endDate).toISOString().slice(0, 10),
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
    total: prepared.total,
  };
}
