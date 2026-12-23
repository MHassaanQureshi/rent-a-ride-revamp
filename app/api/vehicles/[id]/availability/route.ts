import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";
import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { NON_BLOCKING_STATUSES } from "@/lib/constants";
import User from "@/models/user";
import { getProviderExpiredDocuments, getVehicleExpiredDocuments } from "@/lib/documentExpiry";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
    }

    await connectDataBase();
    const vehicle = await Vehicle.findById(id)
      .select("availability fromavailabilityDate toavailabilityDate blockedDates isSuspended suspendedReason registrationDocs provider_id")
      .lean<{
        availability?: string;
        fromavailabilityDate?: string;
        toavailabilityDate?: string;
        blockedDates?: string[];
        isSuspended?: boolean;
        suspendedReason?: string;
        registrationDocs?: any[];
        provider_id?: { toString(): string };
      } | null>();

    if (!vehicle) {
      return apiError("NOT_FOUND", "Vehicle not found.", 404);
    }
    const provider = vehicle.provider_id
      ? await User.findById(vehicle.provider_id)
          .select("verificationDocs suspended")
          .lean<any>()
      : null;
    const unavailable =
      vehicle.availability === "No" ||
      vehicle.isSuspended ||
      getVehicleExpiredDocuments(vehicle).length > 0 ||
      provider?.suspended ||
      getProviderExpiredDocuments(provider).length > 0;

    const activeBookings = await bookings
      .find({
        Vehicle_id: id,
        Delivery_status: { $nin: NON_BLOCKING_STATUSES },
      })
      .select("startDate endDate")
      .lean();

    return NextResponse.json({
      availability: vehicle.availability || "Yes",
      unavailable,
      suspendedReason: vehicle.suspendedReason || "",
      fromavailabilityDate: vehicle.fromavailabilityDate || "",
      toavailabilityDate: vehicle.toavailabilityDate || "",
      blockedDates: vehicle.blockedDates || [],
      bookedRanges: activeBookings.map((b) => ({
        startDate: b.startDate,
        endDate: b.endDate,
      })),
    });
  } catch (err) {
    return handleApiError(err, "GET /api/vehicles/[id]/availability");
  }
}
