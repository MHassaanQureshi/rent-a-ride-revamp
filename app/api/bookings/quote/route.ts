import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import { computeRentalDays, parseDateOnly } from "@/lib/constants";
import bookings from "@/models/booking";
import { MAX_RENTAL_DAYS, blockingBookingFilter, daysBetween } from "@/lib/bookingRules";
import { priceBooking } from "@/lib/pricing";
import { MARKETPLACE_CONFIG } from "@/lib/marketplaceConfig";

export async function GET(request: NextRequest) {
  try {
    const { response } = await requireSession();
    if (response) return response;
    await connectDataBase();
    const params = request.nextUrl.searchParams;
    const vehicleId = params.get("vehicleId") || "";
    const startDate = params.get("start") || "";
    const endDate = params.get("end") || "";
    const driveMode = params.get("driveMode") === "with_driver" ? "with_driver" : "self_drive";
    if (!isValidObjectId(vehicleId)) return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
    const start = parseDateOnly(startDate);
    const end = parseDateOnly(endDate);
    if (!start || !end || end < start) return apiError("INVALID_DATES", "Please provide valid dates.", 400);
    if (daysBetween(start, end) > MAX_RENTAL_DAYS) {
      return apiError("RENTAL_TOO_LONG", `A booking can be at most ${MAX_RENTAL_DAYS} days.`, 400);
    }
    const vehicle = await Vehicle.findById(vehicleId).lean<{
      price: number;
      driverMode?: "self_drive" | "with_driver" | "both";
      driverFeePerDay?: number;
      securityDeposit?: number;
      cancellationPolicy?: "flexible" | "moderate" | "strict";
    } | null>();
    if (!vehicle) return apiError("NOT_FOUND", "Vehicle not found.", 404);

    const overlapping = await bookings.find({
      Vehicle_id: vehicleId,
      ...blockingBookingFilter(),
      startDate: { $lte: end },
      endDate: { $gte: start },
    }).select("_id").lean();
    if (overlapping.length) return apiError("DATE_CONFLICT", "This vehicle is unavailable for those dates.", 409);

    const days = computeRentalDays(start, end);
    const price = priceBooking({ days, vehicle, driveMode });

    return NextResponse.json({
      days,
      rentalAmount: price.rentalAmount,
      driverFeeTotal: price.driverFeeTotal,
      platformFee: price.platformFee,
      securityDeposit: price.securityDeposit ?? null,
      totalToPay: price.totalToPay,
      cancellationPolicy: vehicle.cancellationPolicy || "moderate",
      refundPercent: MARKETPLACE_CONFIG.cancellationPolicies[vehicle.cancellationPolicy || "moderate"],
    });
  } catch (error) {
    return handleApiError(error, "GET /api/bookings/quote");
  }
}
