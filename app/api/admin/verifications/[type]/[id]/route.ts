import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import Vehicle from "@/models/vehicle";
import { createNotification } from "@/lib/notify";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ type: string; id: string }> }
) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    const { type, id } = await params;
    if (!["user", "vehicle"].includes(type) || !isValidObjectId(id)) {
      return apiError("INVALID_REQUEST", "Invalid verification target.", 400);
    }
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
    if (type === "user") {
      const user = await User.findById(id);
      if (!user) return apiError("NOT_FOUND", "User not found.", 404);
      user.verificationStatus = raw.action === "approve" ? "verified" : "rejected";
      user.verificationReviewedAt = new Date();
      user.verificationNote = raw.action === "reject" ? raw.note!.trim() : "";
      await user.save();
      await createNotification(
        user._id.toString(),
        "verification_result",
        raw.action === "approve" ? "Verification approved" : "Verification rejected",
        raw.action === "approve" ? "Your identity papers were verified." : raw.note!.trim(),
        "/profile"
      );
    } else {
      const vehicle = await Vehicle.findById(id);
      if (!vehicle) return apiError("NOT_FOUND", "Vehicle not found.", 404);
      vehicle.docVerificationStatus = raw.action === "approve" ? "verified" : "rejected";
      vehicle.docVerificationReviewedAt = new Date();
      vehicle.docVerificationNote = raw.action === "reject" ? raw.note!.trim() : "";
      await vehicle.save();
      await createNotification(
        vehicle.provider_id.toString(),
        "verification_result",
        raw.action === "approve" ? "Vehicle papers approved" : "Vehicle papers rejected",
        raw.action === "approve" ? `${vehicle.name} is now verified.` : raw.note!.trim(),
        "/dashboard/provider"
      );
    }
    return NextResponse.json({ message: "Verification updated." });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/verifications/[type]/[id]");
  }
}
