import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId, readJson } from "@/lib/api";
import { isAdminEmail, requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import { createNotification } from "@/lib/notify";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    const { id } = await params;
    if (!isValidObjectId(id)) return apiError("INVALID_ID", "Invalid user ID.", 400);
    const raw = await readJson(request) as
      | { suspended?: boolean; reason?: string }
      | null;
    if (typeof raw?.suspended !== "boolean") {
      return apiError("VALIDATION_ERROR", "Choose suspend or unsuspend.", 400);
    }
    await connectDataBase();
    const user = await User.findById(id);
    if (!user) return apiError("NOT_FOUND", "User not found.", 404);
    if (raw.suspended && isAdminEmail(user.email)) {
      return apiError("FORBIDDEN", "Admin accounts cannot be suspended.", 403);
    }
    user.suspended = raw.suspended;
    user.suspendedReason = raw.suspended ? raw.reason?.trim() || "Suspended by admin." : "";
    await user.save();
    await createNotification(
      user._id.toString(),
      "account_status",
      raw.suspended ? "Account suspended" : "Account restored",
      user.suspendedReason,
      "/profile"
    );
    return NextResponse.json({ message: raw.suspended ? "User suspended." : "User restored." });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/users/[id]/suspend");
  }
}
