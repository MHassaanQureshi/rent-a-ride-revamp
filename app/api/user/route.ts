import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";
import { NextRequest, NextResponse } from "next/server";
import {
  apiError,
  checkRateLimit,
  formatZodErrors,
  getClientKey,
  handleApiError,
} from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { registerSchema } from "@/lib/validation";

// Do NOT expose user listings publicly.
export async function GET() {
  return apiError("METHOD_NOT_ALLOWED", "Listing all users is not allowed.", 405);
}

// Register a new user (User or Provider).
export async function POST(request: NextRequest) {
  try {
    if (!checkRateLimit(getClientKey(request, "register"), 15, 60_000)) {
      return apiError("RATE_LIMITED", "Too many registration attempts. Please try again shortly.", 429);
    }

    await connectDataBase();
    const raw = await request.json().catch(() => null);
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

    if (existingUser) {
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

// Delete own account (with cascade cleanup matching existing behavior).
export async function DELETE() {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    await connectDataBase();

    const deletedItem = await User.findByIdAndDelete(sessionUser.id);
    if (!deletedItem) {
      return apiError("NOT_FOUND", "User not found.", 404);
    }

    await Promise.all([
      bookings.deleteMany({ provider_id: sessionUser.id }),
      Vehicle.deleteMany({ provider_id: sessionUser.id }),
    ]);

    return NextResponse.json({
      message: "User deletion success",
      status: 200,
    });
  } catch (error) {
    return handleApiError(error, "DELETE /api/user");
  }
}
