import { NextRequest, NextResponse } from "next/server";
import { connectDataBase } from "@/lib/db";
import booking from "@/models/booking";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireSession } from "@/lib/authz";

// Backward-compatible route for provider removing their own booking as renter
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    const { id } = await params;
    if (!isValidObjectId(id)) {
      return apiError("INVALID_ID", "Invalid booking ID.", 400);
    }

    await connectDataBase();
    const existing = await booking.findById(id);
    if (!existing) {
      return apiError("NOT_FOUND", "Booking not found.", 404);
    }

    if (existing.user_id?.toString() !== sessionUser.id) {
      return apiError("FORBIDDEN", "You can only remove your own bookings.", 403);
    }

    if (sessionUser.role === "provider") {
      existing.providerasUserDeleted = true;
    } else {
      existing.userDeleted = true;
    }
    await existing.save();

    if (
      (existing.userDeleted && existing.providerDeleted) ||
      (existing.providerasUserDeleted && existing.providerDeleted)
    ) {
      await booking.findByIdAndDelete(id);
    }

    return NextResponse.json({
      message: "Booking removed from your list",
      updatedBooking: existing,
    });
  } catch (error) {
    return handleApiError(error, "POST /api/bookings/updateasuser/[id]");
  }
}
