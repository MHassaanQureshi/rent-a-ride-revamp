import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import { blockingBookingFilter } from "@/lib/bookingRules";
import User from "@/models/user";
import bookings from "@/models/booking";
import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, isValidObjectId, readJson, MAX_UPLOAD_BYTES } from "@/lib/api";
import { requireProvider } from "@/lib/authz";
import { toBasePricing, toPriceInput } from "@/lib/pricing";
import { vehicleUpdateSchema } from "@/lib/validation";
import { toPublicVehicle } from "@/lib/publicVehicle";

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
          ...blockingBookingFilter(),
        })
        .select("startDate endDate Delivery_status")
        .lean(),
    ]);

    return NextResponse.json({
      ...toPublicVehicle(vehicle),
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
    const existing = await Vehicle.findById(id).lean<{ provider_id?: { toString(): string }; fromavailabilityDate?: string; toavailabilityDate?: string; name?: string; model?: string; Vehicletype?: string; docVerificationStatus?: string } | null>();
    if (!existing) {
      return apiError("NOT_FOUND", "Vehicle not found.", 404);
    }

    if (existing.provider_id?.toString() !== sessionUser.id) {
      return apiError("FORBIDDEN", "You can only edit your own vehicles.", 403);
    }

    const raw = await readJson(req, MAX_UPLOAD_BYTES);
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
    const { inputCurrency, ...changes } = parsed.data;
    for (const [key, value] of Object.entries(changes)) {
      if (value !== undefined) updateFields[key] = value;
    }
    const pricing = toBasePricing(changes, inputCurrency);
    if (Object.keys(pricing.errors).length) {
      return apiError("VALIDATION_ERROR", Object.values(pricing.errors)[0], 400, pricing.errors);
    }
    Object.assign(updateFields, pricing.base);
    for (const [key, value] of Object.entries(toPriceInput(pricing))) {
      updateFields[`priceInput.${key}`] = value;
    }
    // Approved papers describe one vehicle. Changing what it is needs a new review.
    const identityChanged = (["name", "model", "Vehicletype"] as const).some(
      (key) => changes[key] !== undefined && changes[key] !== existing[key]
    );
    if (identityChanged && existing.docVerificationStatus === "verified") {
      updateFields.docVerificationStatus = "pending_review";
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

    const activeCount = await bookings.countDocuments({ Vehicle_id: id, ...blockingBookingFilter() });
    if (activeCount > 0) {
      return apiError(
        "ACTIVE_BOOKINGS",
        `This vehicle has ${activeCount} open booking${activeCount === 1 ? "" : "s"}. Finish or decline ${activeCount === 1 ? "it" : "them"} first, or pause the vehicle.`,
        409
      );
    }

    // Past bookings are kept: they are the renter's record and the payment history.
    await Vehicle.findByIdAndDelete(id);
    return NextResponse.json({ message: "Vehicle deleted successfully" });
  } catch (error) {
    return handleApiError(error, "DELETE /api/vehicles/[id]");
  }
}
