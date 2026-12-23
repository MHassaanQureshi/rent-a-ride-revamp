import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import { computeRentalDays, parseDateOnly, rangesOverlap } from "@/lib/constants";
import bookings from "@/models/booking";
import { NON_BLOCKING_STATUSES } from "@/lib/constants";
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
      Delivery_status: { $nin: NON_BLOCKING_STATUSES },
      startDate: { $lte: end },
      endDate: { $gte: start },
    }).select("_id").lean();
    if (overlapping.length) return apiError("DATE_CONFLICT", "This vehicle is unavailable for those dates.", 409);

    const days = computeRentalDays(start, end);
    const rentalAmount = Math.round(days * Number(vehicle.price || 0) * 100) / 100;
    const withDriver =
      driveMode === "with_driver" &&
      (vehicle.driverMode === "with_driver" || vehicle.driverMode === "both");
    const driverFeeTotal = withDriver
      ? Math.round(days * Number(vehicle.driverFeePerDay || 0) * 100) / 100
      : 0;
    const platformFee =
      MARKETPLACE_CONFIG.platformFeePercent === null
        ? null
        : Math.round(rentalAmount * MARKETPLACE_CONFIG.platformFeePercent / 100 * 100) / 100;
    const securityDeposit =
      typeof vehicle.securityDeposit === "number"
        ? vehicle.securityDeposit
        : MARKETPLACE_CONFIG.defaultSecurityDeposit;
    const subtotal = rentalAmount + driverFeeTotal;
    const totalToPay =
      Math.round((subtotal + (platformFee || 0) + (securityDeposit || 0)) * 100) / 100;

    return NextResponse.json({
      days,
      rentalAmount,
      driverFeeTotal,
      platformFee,
      securityDeposit,
      totalToPay,
      cancellationPolicy: vehicle.cancellationPolicy || "moderate",
    });
  } catch (error) {
    return handleApiError(error, "GET /api/bookings/quote");
  }
}
