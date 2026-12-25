import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import { handleApiError } from "@/lib/api";

export async function GET(request: NextRequest) {
  try {
    const { response } = await requireSuperAdmin();
    if (response) return response;
    await connectDataBase();
    const status = request.nextUrl.searchParams.get("status");
    const filter: Record<string, unknown> = { role: "provider" };
    if (status && ["pending", "approved", "rejected"].includes(status)) {
      filter.providerApprovalStatus = status;
    }
    const providers = await User.find(filter)
      .select("name email phone address role providerApprovalStatus providerApprovedAt providerApprovalNote verificationStatus verificationDocs")
      .sort({ createdAt: -1 })
      .lean();
    return NextResponse.json(providers.map((item: any) => ({
      _id: item._id.toString(),
      name: item.name,
      email: item.email,
      phone: item.phone,
      address: item.address,
      providerApprovalStatus: item.providerApprovalStatus || "approved",
      providerApprovedAt: item.providerApprovedAt,
      providerApprovalNote: item.providerApprovalNote,
      verificationStatus: item.verificationStatus,
      verificationDocs: item.verificationDocs,
    })));
  } catch (error) {
    return handleApiError(error, "GET /api/admin/providers");
  }
}
