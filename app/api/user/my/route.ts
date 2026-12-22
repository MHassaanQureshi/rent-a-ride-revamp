import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import Doc from "@/models/documents";
import bookings from "@/models/booking";
import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { profileUpdateSchema } from "@/lib/validation";

export async function GET() {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    await connectDataBase();
    const user = await User.findById(sessionUser.id).select("-password -resetTokenHash -resetTokenExpires").lean();
    if (!user) {
      return apiError("NOT_FOUND", "User not found.", 404);
    }

    // Verification status: check if the user has ever uploaded documents for any booking
    const userBookings = await bookings.find({ user_id: sessionUser.id }).select("_id").lean();
    const bookingIds = userBookings.map((b) => b._id);
    const docsCount = bookingIds.length > 0 ? await Doc.countDocuments({ booking_id: { $in: bookingIds } }) : 0;

    return NextResponse.json({
      ...user,
      documentsUploaded: docsCount > 0,
      documentsCount: docsCount,
    });
  } catch (error) {
    return handleApiError(error, "GET /api/user/my");
  }
}

async function handleProfileUpdate(request: NextRequest) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    await connectDataBase();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return apiError("INVALID_BODY", "Invalid request body.", 400);
    }

    // Whitelist ONLY safe profile fields; never accept role, password, _id, email
    const parsed = profileUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please check your profile fields.",
        400,
        formatZodErrors(parsed.error.issues)
      );
    }

    const updated = await User.findByIdAndUpdate(
      sessionUser.id,
      {
        $set: {
          name: parsed.data.name,
          phone: parsed.data.phone,
          address: parsed.data.address,
        },
      },
      { new: true, runValidators: true }
    )
      .select("-password -resetTokenHash -resetTokenExpires")
      .lean();

    if (!updated) {
      return apiError("NOT_FOUND", "User not found.", 404);
    }

    return NextResponse.json({
      message: "Profile updated successfully",
      data: updated,
    });
  } catch (error) {
    return handleApiError(error, "PATCH /api/user/my");
  }
}

export async function PATCH(request: NextRequest) {
  return handleProfileUpdate(request);
}

export async function POST(request: NextRequest) {
  return handleProfileUpdate(request);
}
