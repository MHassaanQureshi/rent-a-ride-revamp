import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import bcrypt from "bcrypt";
import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, readJson } from "@/lib/api";
import { isSuperAdminEmail, requireSession } from "@/lib/authz";
import { rateLimit } from "@/lib/rateLimit";
import { changePasswordSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;
    if (isSuperAdminEmail(sessionUser.email)) {
      return apiError("FORBIDDEN", "The Super Admin password is set in the server configuration.", 403);
    }
    if (!(await rateLimit(`change-password:${sessionUser.id}`, 10, 15 * 60_000))) {
      return apiError("RATE_LIMITED", "Too many attempts. Please try again in 15 minutes.", 429);
    }

    await connectDataBase();
    const raw = await readJson(request);
    if (!raw || typeof raw !== "object") {
      return apiError("INVALID_BODY", "Invalid request body.", 400);
    }

    const parsed = changePasswordSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please check your password fields.",
        400,
        formatZodErrors(parsed.error.issues)
      );
    }

    const user = await User.findById(sessionUser.id).select("+password");
    if (!user || !user.password) {
      return apiError("NOT_FOUND", "User not found.", 404);
    }

    const matches = await bcrypt.compare(parsed.data.currentPassword, user.password);
    if (!matches) {
      return apiError("INVALID_PASSWORD", "Current password is incorrect.", 400, {
        currentPassword: "Current password is incorrect.",
      });
    }

    user.password = parsed.data.newPassword;
    user.passwordChangedAt = new Date(); // Signs out every existing session.
    await user.save(); // Triggers pre-save bcrypt hash

    return NextResponse.json({ message: "Password updated successfully." });
  } catch (error) {
    return handleApiError(error, "POST /api/user/change-password");
  }
}
