import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import User from "@/models/user";
import bookings from "@/models/booking";
import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, isValidObjectId } from "@/lib/api";
import { requireProvider } from "@/lib/authz";
import { ACTIVE_VEHICLE_BLOCKING_STATUSES, NON_BLOCKING_STATUSES } from "@/lib/constants";
import { vehicleUpdateSchema } from "@/lib/validation";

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
    const vehicle = await Vehicle.findById(id).lean();
    if (!vehicle) {
      return apiError("NOT_FOUND", "Vehicle not found.", 404);
    }

    const [provider, activeBookings] = await Promise.all([
      User.findById((vehicle as { provider_id?: unknown }).provider_id)
        .select("name")
        .lean<{ name?: string } | null>(),
      bookings
        .find({
          Vehicle_id: id,
          Delivery_status: { $nin: NON_BLOCKING_STATUSES },
        })
        .select("startDate endDate Delivery_status")
        .lean(),
    ]);

    return NextResponse.json({
      ...vehicle,
      providerName: provider?.name || "Unknown Provider",
      bookedRanges: activeBookings.map((b) => ({
        startDate: b.startDate,
        endDate: b.endDate,
      })),
    });
  } catch (err) {
    return handleApiError(err, "GET /api/vehicles/[id]");
  }
}

async function handleVehicleUpdate(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response } = await requireProvider();
    if (response || !sessionUser) return response!;

    const { id } = await params;
    if (!isValidObjectId(id)) {
      return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
    }

    await connectDataBase();
    const existing = await Vehicle.findById(id).lean<{ provider_id?: { toString(): string }; fromavailabilityDate?: string; toavailabilityDate?: string } | null>();
    if (!existing) {
      return apiError("NOT_FOUND", "Vehicle not found.", 404);
    }

    if (existing.provider_id?.toString() !== sessionUser.id) {
      return apiError("FORBIDDEN", "You can only edit your own vehicles.", 403);
    }

    const raw = await req.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return apiError("INVALID_BODY", "Invalid request body.", 400);
    }

    // Normalize legacy lowercase vehicletype field if sent
    const normalizedInput = {
      ...(raw as Record<string, unknown>),
      Vehicletype:
        (raw as Record<string, unknown>).Vehicletype ??
        (raw as Record<string, unknown>).vehicletype,
    };

    const parsed = vehicleUpdateSchema.safeParse(normalizedInput);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please check your vehicle details.",
        400,
        formatZodErrors(parsed.error.issues)
      );
    }

    const nextFrom = parsed.data.fromavailabilityDate ?? existing.fromavailabilityDate;
    const nextTo = parsed.data.toavailabilityDate ?? existing.toavailabilityDate;
    if (nextFrom && nextTo && new Date(nextTo) < new Date(nextFrom)) {
      return apiError("VALIDATION_ERROR", "Available Till date must be on or after Available From date.", 400, {
        toavailabilityDate: "Available Till date must be on or after Available From date.",
      });
    }

    const updateFields: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined) updateFields[key] = value;
    }
    if (parsed.data.image) {
      updateFields.images = parsed.data.image;
    }

    const updatedItem = await Vehicle.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    return NextResponse.json({
      message: "Vehicle updated successfully",
      data: updatedItem,
    });
  } catch (error) {
    return handleApiError(error, "PATCH /api/vehicles/[id]");
  }
}

export const PATCH = handleVehicleUpdate;
export const POST = handleVehicleUpdate;

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response } = await requireProvider();
    if (response || !sessionUser) return response!;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
    }

    await connectDataBase();
    const existing = await Vehicle.findById(id).lean<{ provider_id?: { toString(): string } } | null>();
    if (!existing) {
      return apiError("NOT_FOUND", "Vehicle not found.", 404);
    }

    if (existing.provider_id?.toString() !== sessionUser.id) {
      return apiError("FORBIDDEN", "You can only delete your own vehicles.", 403);
    }

    const force = new URL(req.url).searchParams.get("force") === "true";
    const activeCount = await bookings.countDocuments({
      Vehicle_id: id,
      Delivery_status: { $in: ACTIVE_VEHICLE_BLOCKING_STATUSES },
    });

    if (activeCount > 0 && !force) {
      return apiError(
        "ACTIVE_BOOKINGS",
        `This vehicle has ${activeCount} active booking${activeCount === 1 ? "" : "s"}. Confirm deletion to proceed.`,
        409
      );
    }

    const deletedItem = await Vehicle.findByIdAndDelete(id);
    const deleteBookingResult = await bookings.deleteMany({ Vehicle_id: id });

    return NextResponse.json({
      message: "Vehicle and related bookings deleted successfully",
      deletedVehicle: deletedItem,
      deletedBookingsCount: deleteBookingResult.deletedCount,
    });
  } catch (error) {
    return handleApiError(error, "DELETE /api/vehicles/[id]");
  }
}
