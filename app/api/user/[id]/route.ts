import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";
import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, isValidObjectId } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { profileUpdateSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    const { id } = await params;
    const targetId = id === "my" ? sessionUser.id : id;

    if (!isValidObjectId(targetId)) {
      return apiError("INVALID_ID", "Invalid user ID.", 400);
    }

    if (targetId !== sessionUser.id) {
      return apiError("FORBIDDEN", "You can only access your own account.", 403);
    }

    await connectDataBase();
    const user = await User.findById(targetId)
      .select("-password -resetTokenHash -resetTokenExpires")
      .lean();

    if (!user) {
      return apiError("NOT_FOUND", "User not found.", 404);
    }

    return NextResponse.json(id === "my" ? user : { message: "User found", status: 200, data: user });
  } catch (err) {
    return handleApiError(err, "GET /api/user/[id]");
  }
}

async function handleUpdate(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    const { id } = await params;
    const targetId = id === "my" ? sessionUser.id : id;

    if (!isValidObjectId(targetId)) {
      return apiError("INVALID_ID", "Invalid user ID.", 400);
    }

    if (targetId !== sessionUser.id) {
      return apiError("FORBIDDEN", "You can only update your own account.", 403);
    }

    const raw = await req.json().catch(() => null);
    const parsed = profileUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please check your profile fields.",
        400,
        formatZodErrors(parsed.error.issues)
      );
    }

    await connectDataBase();
    const updatedUser = await User.findByIdAndUpdate(
      targetId,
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

    if (!updatedUser) {
      return apiError("NOT_FOUND", "User not found.", 404);
    }

    return NextResponse.json({
      message: "User updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    return handleApiError(error, "POST /api/user/[id]");
  }
}

export const POST = handleUpdate;
export const PATCH = handleUpdate;

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    const { id } = await params;
    const targetId = id === "my" || id === "delete" ? sessionUser.id : id;

    if (!isValidObjectId(targetId)) {
      return apiError("INVALID_ID", "Invalid user ID.", 400);
    }

    if (targetId !== sessionUser.id) {
      return apiError("FORBIDDEN", "You can only delete your own account.", 403);
    }

    await connectDataBase();
    const deletedUser = await User.findByIdAndDelete(targetId);
    if (!deletedUser) {
      return apiError("NOT_FOUND", "User not found.", 404);
    }

    await Promise.all([
      bookings.deleteMany({ provider_id: targetId }),
      Vehicle.deleteMany({ provider_id: targetId }),
    ]);

    return NextResponse.json({
      message: "User deleted successfully",
    });
  } catch (error) {
    return handleApiError(error, "DELETE /api/user/[id]");
  }
}
