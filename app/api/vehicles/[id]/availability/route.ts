import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";
import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { NON_BLOCKING_STATUSES } from "@/lib/constants";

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
      .select("availability fromavailabilityDate toavailabilityDate")
      .lean<{
        availability?: string;
        fromavailabilityDate?: string;
        toavailabilityDate?: string;
      } | null>();

    if (!vehicle) {
      return apiError("NOT_FOUND", "Vehicle not found.", 404);
    }

    const activeBookings = await bookings
      .find({
        Vehicle_id: id,
        Delivery_status: { $nin: NON_BLOCKING_STATUSES },
      })
      .select("startDate endDate")
      .lean();

    return NextResponse.json({
      availability: vehicle.availability || "Yes",
      fromavailabilityDate: vehicle.fromavailabilityDate || "",
      toavailabilityDate: vehicle.toavailabilityDate || "",
      bookedRanges: activeBookings.map((b) => ({
        startDate: b.startDate,
        endDate: b.endDate,
      })),
    });
  } catch (err) {
    return handleApiError(err, "GET /api/vehicles/[id]/availability");
  }
}
