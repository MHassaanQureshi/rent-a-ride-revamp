import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireSuperAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import { createNotification } from "@/lib/notify";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user, response } = await requireSuperAdmin();
    if (response || !user) return response!;
    const { id } = await params;
    if (!isValidObjectId(id)) return apiError("INVALID_ID", "Invalid provider ID.", 400);
    const raw = await request.json().catch(() => null) as
      | { action?: "approve" | "reject"; note?: string }
      | null;
    if (!raw?.action || !["approve", "reject"].includes(raw.action)) {
      return apiError("VALIDATION_ERROR", "Choose approve or reject.", 400);
    }
    if (raw.action === "reject" && !raw.note?.trim()) {
      return apiError("VALIDATION_ERROR", "A rejection note is required.", 400);
    }
    await connectDataBase();
    const provider = await User.findOne({ _id: id, role: "provider" });
    if (!provider) return apiError("NOT_FOUND", "Provider not found.", 404);
    provider.providerApprovalStatus = raw.action === "approve" ? "approved" : "rejected";
    provider.providerApprovedAt = raw.action === "approve" ? new Date() : undefined;
    provider.providerApprovedBy = raw.action === "approve" ? user.id : undefined;
    provider.providerApprovalNote = raw.action === "reject" ? raw.note!.trim() : "";
    await provider.save();
    await createNotification(
      provider._id.toString(),
      "provider_approval",
      raw.action === "approve" ? "Provider approved" : "Provider application rejected",
      raw.action === "approve"
        ? "You can now add and manage vehicles."
        : raw.note!.trim(),
      "/dashboard/provider"
    );
    return NextResponse.json({
      message: raw.action === "approve" ? "Provider approved." : "Provider rejected.",
      providerApprovalStatus: provider.providerApprovalStatus,
    });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/providers/[id]/approve");
  }
}
