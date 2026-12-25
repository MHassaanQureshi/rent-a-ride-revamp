import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import Vehicle from "@/models/vehicle";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    await connectDataBase();
    const [users, vehicles] = await Promise.all([
      User.find({ verificationStatus: "pending_review" })
        .select("name email role verificationDocs verificationSubmittedAt")
        .lean(),
      Vehicle.find({ docVerificationStatus: "pending_review" })
        .select("name provider_id registrationDocs docVerificationStatus")
        .populate("provider_id", "name email")
        .lean(),
    ]);
    return NextResponse.json({
      users: users.map((item: any) => ({
        _id: item._id.toString(),
        name: item.name,
        email: item.email,
        role: item.role,
        verificationDocs: item.verificationDocs,
        verificationSubmittedAt: item.verificationSubmittedAt,
      })),
      vehicles: vehicles.map((item: any) => ({
        _id: item._id.toString(),
        name: item.name,
        provider: item.provider_id,
        registrationDocs: item.registrationDocs,
      })),
    });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/verifications");
  }
}
