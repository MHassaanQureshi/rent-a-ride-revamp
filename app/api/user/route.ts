import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import { NextRequest, NextResponse } from "next/server";
import {
  apiError,
  formatZodErrors,
  handleApiError,
  readJson
} from "@/lib/api";
import { isAdminEmail, requireSession } from "@/lib/authz";
import { deleteAccount } from "@/lib/account";
import { getClientIp, rateLimit } from "@/lib/rateLimit";
import { registerSchema } from "@/lib/validation";

// Do NOT expose user listings publicly.
export async function GET() {
  return apiError("METHOD_NOT_ALLOWED", "Listing all users is not allowed.", 405);
}

// Register a new user (User or Provider).
export async function POST(request: NextRequest) {
  try {
    if (!(await rateLimit(`register:${getClientIp(request.headers)}`, 10, 60 * 60_000))) {
      return apiError("RATE_LIMITED", "Too many registration attempts. Please try again shortly.", 429);
    }

    await connectDataBase();
    const raw = await readJson(request);
    if (!raw || typeof raw !== "object") {
      return apiError("INVALID_BODY", "Invalid request body.", 400);
    }

    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please check your registration details.",
        400,
        formatZodErrors(parsed.error.issues)
      );
    }

    const { name, email, phone, role, password, address } = parsed.data;
    const existingUser = await User.findOne({ email }).lean();

    // Admin rights follow the configured email address, so nobody may claim one by signing up.
    if (existingUser || isAdminEmail(email)) {
      return apiError("EMAIL_EXISTS", "An account with this email already exists.", 409, {
        email: "This email is already registered.",
      });
    }

    const user = await User.create({
      name,
      email,
      phone,
      role,
      password,
      address,
      providerApprovalStatus: role === "provider" ? "pending" : "unapproved",
    });

    return NextResponse.json(
      {
        message: "created",
        data: {
          _id: user._id.toString(),
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          address: user.address,
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return apiError("EMAIL_EXISTS", "An account with this email already exists.", 409, {
        email: "This email is already registered.",
      });
    }
    return handleApiError(error, "POST /api/user");
  }
}

// Delete own account.
export async function DELETE() {
  try {
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    const refusal = await deleteAccount(user);
    if (refusal) return refusal;
    return NextResponse.json({ message: "User deletion success", status: 200 });
  } catch (error) {
    return handleApiError(error, "DELETE /api/user");
  }
}
