import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import Vehicle from "@/models/vehicle";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    const { id } = await params;
    if (!isValidObjectId(id)) return apiError("INVALID_ID", "Invalid user ID.", 400);
    await connectDataBase();
    const user = await User.findById(id)
      .select("name email phone address role suspended suspendedReason verificationStatus verificationDocs verificationSubmittedAt verificationReviewedAt verificationNote providerApprovalStatus providerApprovalNote")
      .lean<any>();
    if (!user) return apiError("NOT_FOUND", "User not found.", 404);

    let vehicles: any[] = [];
    if (user.role === "provider") {
      vehicles = await Vehicle.find({ provider_id: id })
        .select("name model fuel_type color description price image Vehicletype city address availability fromavailabilityDate toavailabilityDate driverMode driverFeePerDay bookingMode cancellationPolicy securityDeposit docVerificationStatus registrationDocs docVerificationNote featured")
        .sort({ createdAt: -1 })
        .lean();
    }

    return NextResponse.json({
      _id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      address: user.address || "",
      role: user.role,
      suspended: Boolean(user.suspended),
      suspendedReason: user.suspendedReason || "",
      verificationStatus: user.verificationStatus,
      verificationDocs: user.verificationDocs || {},
      verificationSubmittedAt: user.verificationSubmittedAt,
      verificationReviewedAt: user.verificationReviewedAt,
      verificationNote: user.verificationNote || "",
      providerApprovalStatus: user.providerApprovalStatus,
      providerApprovalNote: user.providerApprovalNote || "",
      vehicles: vehicles.map((item: any) => ({
        _id: item._id.toString(),
        name: item.name,
        model: item.model,
        fuel_type: item.fuel_type,
        color: item.color,
        description: item.description,
        price: item.price,
        image: item.image || [],
        Vehicletype: item.Vehicletype,
        city: item.city,
        address: item.address,
        availability: item.availability,
        fromavailabilityDate: item.fromavailabilityDate,
        toavailabilityDate: item.toavailabilityDate,
        driverMode: item.driverMode,
        driverFeePerDay: item.driverFeePerDay,
        bookingMode: item.bookingMode,
        cancellationPolicy: item.cancellationPolicy,
        securityDeposit: item.securityDeposit,
        docVerificationStatus: item.docVerificationStatus,
        registrationDocs: item.registrationDocs || [],
        docVerificationNote: item.docVerificationNote || "",
        featured: Boolean(item.featured),
      })),
    });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/users/[id]");
  }
}
