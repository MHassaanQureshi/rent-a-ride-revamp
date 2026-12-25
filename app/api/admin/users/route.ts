import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/authz";
import { escapeRegex } from "@/lib/constants";
import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import { handleApiError } from "@/lib/api";

export async function GET(request: NextRequest) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    await connectDataBase();
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const filter: Record<string, unknown> = {};
    if (search) {
      filter.$or = [
        { name: { $regex: escapeRegex(search), $options: "i" } },
        { email: { $regex: escapeRegex(search), $options: "i" } },
      ];
    }
    const users = await User.find(filter)
      .select("name email phone address role suspended suspendedReason verificationStatus providerApprovalStatus")
      .sort({ createdAt: -1 })
      .limit(250)
      .lean();
    return NextResponse.json(users.map((item: any) => ({
      _id: item._id.toString(),
      name: item.name,
      email: item.email,
      role: item.role,
      suspended: Boolean(item.suspended),
      suspendedReason: item.suspendedReason,
      verificationStatus: item.verificationStatus,
      phone: item.phone || "",
      address: item.address || "",
      providerApprovalStatus: item.providerApprovalStatus,
    })));
  } catch (error) {
    return handleApiError(error, "GET /api/admin/users");
  }
}
