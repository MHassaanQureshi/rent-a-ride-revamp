import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import User from "@/models/user";
import bookings from "@/models/booking";
import { NON_BLOCKING_STATUSES } from "@/lib/constants";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    const { id } = await params;
    if (!isValidObjectId(id)) return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
    await connectDataBase();
    const vehicle = await Vehicle.findById(id).lean<any>();
    if (!vehicle) return apiError("NOT_FOUND", "Vehicle not found.", 404);
    const provider = await User.findById(vehicle.provider_id)
      .select("name email phone role verificationStatus verificationDocs providerApprovalStatus")
      .lean<any>();
    return NextResponse.json({
      ...vehicle,
      _id: vehicle._id.toString(),
      provider: provider
        ? {
            _id: provider._id.toString(),
            name: provider.name,
            email: provider.email,
            phone: provider.phone || "",
            role: provider.role,
            verificationStatus: provider.verificationStatus,
            verificationDocs: provider.verificationDocs || {},
            providerApprovalStatus: provider.providerApprovalStatus,
          }

          export async function DELETE(
            _request: NextRequest,
            { params }: { params: Promise<{ id: string }> }
          ) {
            try {
              const { response } = await requireAdmin();
              if (response) return response;
              const { id } = await params;
              if (!isValidObjectId(id)) return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
              await connectDataBase();
              const vehicle = await Vehicle.findById(id).select("_id");
              if (!vehicle) return apiError("NOT_FOUND", "Vehicle not found.", 404);
              const activeBooking = await bookings.findOne({
                Vehicle_id: id,
                Delivery_status: { $nin: NON_BLOCKING_STATUSES },
              }).select("_id").lean();
              if (activeBooking) {
                return apiError(
                  "VEHICLE_HAS_ACTIVE_BOOKING",
                  "This vehicle cannot be deleted while it has an active or ongoing booking.",
                  409
                );
              }
              await Vehicle.findByIdAndDelete(id);
              return NextResponse.json({ message: "Vehicle deleted." });
            } catch (error) {
              return handleApiError(error, "DELETE /api/admin/vehicles/[id]");
            }
          }
        : null,
      image: Array.isArray(vehicle.image) ? vehicle.image : [],
      registrationDocs: Array.isArray(vehicle.registrationDocs) ? vehicle.registrationDocs : [],
    });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/vehicles/[id]");
  }
}
