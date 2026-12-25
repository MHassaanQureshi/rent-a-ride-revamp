import { connectDataBase } from "@/lib/db";
import Doc from "@/models/documents";
import bookings from "@/models/booking";
import { WITHOUT_PHOTOS } from "@/lib/bookingRules";
import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireSession } from "@/lib/authz";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    const { bookingId } = await params;
    if (!isValidObjectId(bookingId)) {
      return apiError("INVALID_ID", "Invalid booking ID.", 400);
    }

    await connectDataBase();
    const targetBooking = await bookings.findById(bookingId).select(WITHOUT_PHOTOS).lean<{
      user_id?: { toString(): string };
      provider_id?: { toString(): string };
    } | null>();

    if (!targetBooking) {
      return apiError("NOT_FOUND", "Booking not found.", 404);
    }

    const isRenter = targetBooking.user_id?.toString() === sessionUser.id;
    const isProviderOwner = targetBooking.provider_id?.toString() === sessionUser.id;

    if (!isRenter && !isProviderOwner) {
      return apiError("FORBIDDEN", "You do not have permission to view these documents.", 403);
    }

    const slip = await Doc.findOne({ booking_id: bookingId }).lean();
    if (!slip) {
      return apiError("NOT_FOUND", "No documents uploaded for this booking yet.", 404);
    }

    return NextResponse.json(slip);
  } catch (error) {
    return handleApiError(error, "GET /api/slip/[bookingId]");
  }
}
