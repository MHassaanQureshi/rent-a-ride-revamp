import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import { createNotification } from "@/lib/notify";
import User from "@/models/user";
import { getProviderExpiredDocuments, getVehicleExpiredDocuments } from "@/lib/documentExpiry";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    const { id } = await params;
    if (!isValidObjectId(id)) return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
    const raw = await request.json().catch(() => null) as
      | { suspended?: boolean; reason?: string }
      | null;
    if (typeof raw?.suspended !== "boolean") {
      return apiError("VALIDATION_ERROR", "Choose suspend or unsuspend.", 400);
    }
    if (raw.suspended && !raw.reason?.trim()) {
      return apiError("VALIDATION_ERROR", "A suspension reason is required.", 400);
    }
    await connectDataBase();
    const vehicle = await Vehicle.findById(id);
    if (!vehicle) return apiError("NOT_FOUND", "Vehicle not found.", 404);
    if (!raw.suspended) {
      if (getVehicleExpiredDocuments(vehicle).length) {
        return apiError("VEHICLE_DOCUMENT_EXPIRED", "This vehicle cannot be unsuspended because its documents have expired.", 409);
      }
      const provider = await User.findById(vehicle.provider_id)
        .select("verificationDocs suspended")
        .lean<any>();
      if (provider?.suspended || getProviderExpiredDocuments(provider).length) {
        return apiError("PROVIDER_DOCUMENT_EXPIRED", "This vehicle cannot be unsuspended because the provider documents are expired or suspended.", 409);
      }
    }
    vehicle.isSuspended = raw.suspended;
    vehicle.suspendedReason = raw.suspended ? raw.reason!.trim() : "";
    vehicle.suspendedAt = raw.suspended ? new Date() : undefined;
    await vehicle.save();
    await createNotification(
      vehicle.provider_id.toString(),
      "vehicle_suspension",
      raw.suspended ? "Vehicle suspended" : "Vehicle restored",
      raw.suspended ? `${vehicle.name}: ${raw.reason!.trim()}` : `${vehicle.name} is available again.`,
      "/dashboard/provider"
    );
    return NextResponse.json({
      message: raw.suspended ? "Vehicle suspended." : "Vehicle unsuspended.",
      isSuspended: vehicle.isSuspended,
      suspendedReason: vehicle.suspendedReason,
    });
  } catch (error) {
    return handleApiError(error, "PATCH /api/admin/vehicles/[id]/suspend");
  }
}
