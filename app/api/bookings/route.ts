import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";
import { NextRequest, NextResponse } from "next/server";
import {
  apiError,
  formatZodErrors,
  handleApiError,
  isValidObjectId, readJson
} from "@/lib/api";
import { requireSession } from "@/lib/authz";
import {
  BOOKING_STATUSES,
  computeRentalDays,
  generateBookingNumber,
  parseDateOnly,
  rangesOverlap,
} from "@/lib/constants";
import { bookingCreateSchema } from "@/lib/validation";
import { MAX_RENTAL_DAYS, REQUEST_WINDOW_MS, blockingBookingFilter, daysBetween } from "@/lib/bookingRules";
import { BOOKING_ERRORS, assertRenterCanBook } from "@/lib/bookingService";
import { priceBooking } from "@/lib/pricing";
import { rateLimit } from "@/lib/rateLimit";
import { withVehicleLock } from "@/lib/vehicleLock";
import User from "@/models/user";
import { getProviderExpiredDocuments, getVehicleExpiredDocuments } from "@/lib/documentExpiry";

export async function GET() {
  return apiError(
    "METHOD_NOT_ALLOWED",
    "Use /api/bookings/my or /api/bookings/byid to list your bookings.",
    405
  );
}

export async function POST(request: NextRequest) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;
    if (!(await rateLimit(`booking:${sessionUser.id}`, 10, 60_000))) {
      return apiError("RATE_LIMITED", "Too many booking requests. Please wait a moment.", 429);
    }

    await connectDataBase();
    const raw = await readJson(request);
    if (!raw || typeof raw !== "object") {
      return apiError("INVALID_BODY", "Invalid request body.", 400);
    }

    const normalizedRaw = {
      ...(raw as Record<string, unknown>),
      Vehicle_id:
        (raw as Record<string, unknown>).Vehicle_id ??
        (raw as Record<string, unknown>).vehicle_id,
    };

    const parsed = bookingCreateSchema.safeParse(normalizedRaw);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please check your booking details.",
        400,
        formatZodErrors(parsed.error.issues)
      );
    }

    const { Vehicle_id, name, phone, address, startDate, endDate, paymentmethod, driveMode } = parsed.data;
    if (!isValidObjectId(Vehicle_id)) {
      return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
    }

    const targetVehicle = await Vehicle.findById(Vehicle_id).lean<{
      _id: { toString(): string };
      name: string;
      price: number;
      availability?: string;
      fromavailabilityDate?: string;
      toavailabilityDate?: string;
      provider_id: { toString(): string };
      blockedDates?: string[];
      bookingMode?: "instant_book" | "request_to_approve";
      driverMode?: "self_drive" | "with_driver" | "both";
      driverFeePerDay?: number;
      cancellationPolicy?: "flexible" | "moderate" | "strict";
      securityDeposit?: number;
      isSuspended?: boolean;
      suspendedReason?: string;
      registrationDocs?: any[];
    } | null>();

    if (!targetVehicle) {
      return apiError("NOT_FOUND", "Vehicle not found.", 404);
    }

    if (targetVehicle.isSuspended) {
      return apiError(
        "VEHICLE_SUSPENDED",
        "This vehicle is currently unavailable.",
        409
      );
    }
    if (getVehicleExpiredDocuments(targetVehicle).length) {
      return apiError("VEHICLE_DOCUMENT_EXPIRED", "This vehicle is unavailable because its registration documents expired.", 409);
    }
    const provider = await User.findById(targetVehicle.provider_id)
      .select("suspended verificationDocs")
      .lean<any>();
    if (provider?.suspended || getProviderExpiredDocuments(provider).length) {
      return apiError("PROVIDER_DOCUMENT_EXPIRED", "This provider is unavailable because required documents expired or the account is suspended.", 409);
    }

    // Prevent booking own vehicle (server-side)
    if (targetVehicle.provider_id.toString() === sessionUser.id) {
      return apiError("OWN_VEHICLE", "You cannot book your own vehicle.", 403);
    }

    if (targetVehicle.availability === "No") {
      return apiError(
        "UNAVAILABLE",
        "This vehicle is currently paused by the provider and unavailable for booking.",
        409
      );
    }

    const start = parseDateOnly(startDate);
    const end = parseDateOnly(endDate);
    if (!start || !end) {
      return apiError("INVALID_DATES", "Please select valid start and end dates.", 400, {
        startDate: "Please select valid dates.",
      });
    }

    const today = parseDateOnly(new Date())!;
    if (start < today) {
      return apiError("INVALID_DATES", "Start date cannot be in the past.", 400, {
        startDate: "Start date cannot be in the past.",
      });
    }

    if (end < start) {
      return apiError("INVALID_DATES", "End date must be on or after the start date.", 400, {
        endDate: "End date must be on or after the start date.",
      });
    }

    if (daysBetween(start, end) > MAX_RENTAL_DAYS) {
      return apiError("RENTAL_TOO_LONG", BOOKING_ERRORS.RENTAL_TOO_LONG.message, 400, {
        endDate: BOOKING_ERRORS.RENTAL_TOO_LONG.message,
      });
    }

    const datesCursor = new Date(start);
    while (datesCursor <= end) {
      const date = `${datesCursor.getFullYear()}-${String(datesCursor.getMonth() + 1).padStart(2, "0")}-${String(datesCursor.getDate()).padStart(2, "0")}`;
      if (targetVehicle.blockedDates?.includes(date)) {
        return apiError("DATE_CONFLICT", "This date is blocked by the vehicle provider.", 409);
      }
      datesCursor.setDate(datesCursor.getDate() + 1);
    }

    const availFrom = parseDateOnly(targetVehicle.fromavailabilityDate);
    const availTo = parseDateOnly(targetVehicle.toavailabilityDate);
    if (availFrom && start < availFrom) {
      return apiError(
        "OUTSIDE_WINDOW",
        "Selected start date is before this vehicle's availability window.",
        400,
        { startDate: "Date is outside the vehicle's availability window." }
      );
    }
    if (availTo && end > availTo) {
      return apiError(
        "OUTSIDE_WINDOW",
        "Selected end date is after this vehicle's availability window.",
        400,
        { endDate: "Date is outside the vehicle's availability window." }
      );
    }

    await assertRenterCanBook(sessionUser.id);

    // Check and create under a lock, so two renters cannot take the same days.
    return await withVehicleLock(Vehicle_id, async () => {
    const existingBookings = await bookings
      .find({
        Vehicle_id: targetVehicle._id,
        ...blockingBookingFilter(),
      })
      .select("startDate endDate")
      .lean();

    const hasOverlap = existingBookings.some((b) => {
      const bStart = parseDateOnly(b.startDate);
      const bEnd = parseDateOnly(b.endDate);
      if (!bStart || !bEnd) return false;
      return rangesOverlap(start, end, bStart, bEnd);
    });

    if (hasOverlap) {
      return apiError(
        "DATE_CONFLICT",
        "This vehicle is already booked during your selected dates. Please choose different dates.",
        409,
        { startDate: "These dates overlap an existing booking." }
      );
    }

    // Compute price and days strictly on the server
    const days = computeRentalDays(start, end);
    const price = priceBooking({ days, vehicle: targetVehicle, driveMode });
    const bookingNumber = generateBookingNumber();
    const instantBook = targetVehicle.bookingMode === "instant_book";

    const newBooking = await bookings.create({
      bookingNumber,
      name,
      email: sessionUser.email,
      phone,
      address,
      vehicle_name: targetVehicle.name,
      Vehicle_id: targetVehicle._id,
      user_id: sessionUser.id,
      provider_id: targetVehicle.provider_id,
      startDate: start,
      endDate: end,
      days,
      dailyRate: price.dailyRate,
      totalprice: price.totalprice,
      paymentmethod,
      // Instant booking skips the owner's approval, not the payment.
      Delivery_status: instantBook
        ? BOOKING_STATUSES.WAITING_PAYMENT
        : BOOKING_STATUSES.WAITING_CONFIRMATION,
      driveMode: price.driveMode,
      driverFeeTotal: price.driverFeeTotal,
      requestExpiresAt: instantBook ? undefined : new Date(Date.now() + REQUEST_WINDOW_MS),
      cancellationPolicySnapshot: targetVehicle.cancellationPolicy || "moderate",
      priceBreakdown: {
        rentalAmount: price.rentalAmount,
        driverFeeTotal: price.driverFeeTotal,
        platformFee: price.platformFee,
        providerFee: price.providerFee,
        securityDeposit: price.securityDeposit,
        totalToPay: price.totalToPay,
      },
    });

    // Update legacy single-range fields for backward compatibility only if empty
    await Vehicle.findByIdAndUpdate(targetVehicle._id, {
      $set: {
        bookedfromDate: start.toISOString(),
        bookedtillDate: end.toISOString(),
      },
    });

    return NextResponse.json(
      {
        message: "created",
        data: newBooking,
      },
      { status: 201 }
    );
    });
  } catch (error) {
    const known = error instanceof Error ? BOOKING_ERRORS[error.message] : undefined;
    if (known) return apiError((error as Error).message, known.message, known.status);
    return handleApiError(error, "POST /api/bookings");
  }
}
