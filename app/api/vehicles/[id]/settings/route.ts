import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, isValidObjectId, readJson } from "@/lib/api";
import { requireProvider } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import { vehicleSettingsSchema } from "@/lib/validation";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user, response } = await requireProvider();
    if (response || !user) return response!;
    const { id } = await params;
    if (!isValidObjectId(id)) return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
    const parsed = vehicleSettingsSchema.safeParse(await readJson(request));
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid vehicle settings.", 400, formatZodErrors(parsed.error.issues));
    await connectDataBase();
    const vehicle = await Vehicle.findOne({ _id: id, provider_id: user.id });
    if (!vehicle) return apiError("FORBIDDEN", "Only the vehicle provider can change these settings.", 403);
    if (parsed.data.driverMode !== undefined) vehicle.driverMode = parsed.data.driverMode;
    if (parsed.data.driverFeePerDay !== undefined) {
      vehicle.driverFeePerDay = parsed.data.driverFeePerDay;
      vehicle.set(`priceInput.driverFeePerDay`, { amount: parsed.data.driverFeePerDay, currency: "PKR" });
    }
    if (parsed.data.bookingMode !== undefined) vehicle.bookingMode = parsed.data.bookingMode;
    if (parsed.data.cancellationPolicy !== undefined) vehicle.cancellationPolicy = parsed.data.cancellationPolicy;
    if (parsed.data.securityDeposit !== undefined) {
      vehicle.securityDeposit = parsed.data.securityDeposit;
      vehicle.set(`priceInput.securityDeposit`, { amount: parsed.data.securityDeposit, currency: "PKR" });
    }
    await vehicle.save();
    return NextResponse.json(vehicle);
  } catch (error) {
    return handleApiError(error, "PATCH /api/vehicles/[id]/settings");
  }
}
