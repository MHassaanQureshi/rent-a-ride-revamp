import { connectDataBase } from "@/lib/db";
import booking from "@/models/booking";
import Doc from "@/models/documents";
import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId, readJson } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { isDeletableBookingStatus, normalizeBookingStatus } from "@/lib/constants";
import { syncOverdueAndEnrich, updateBookingStatus } from "@/lib/queries";
import { WITHOUT_PHOTOS, hideRenterContact } from "@/lib/bookingRules";

export async function GET(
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
    const bookingItem = await booking.findById(id).lean<{
      _id: { toString(): string };
      user_id?: { toString(): string };
      provider_id?: { toString(): string };
      Delivery_status: string;
    } | null>();

    if (!bookingItem) {
      return apiError("NOT_FOUND", "Booking not found.", 404);
    }

    const isRenter = bookingItem.user_id?.toString() === sessionUser.id;
    const isProviderOwner = bookingItem.provider_id?.toString() === sessionUser.id;

    if (!isRenter && !isProviderOwner) {
      return apiError("FORBIDDEN", "You do not have permission to view this booking.", 403);
    }

    const [docCount, syncedArr] = await Promise.all([
      Doc.countDocuments({ booking_id: id }),
      syncOverdueAndEnrich([bookingItem]),
    ]);

    return NextResponse.json({
      ...(isRenter ? syncedArr[0] : hideRenterContact(syncedArr[0])),
      hasDocuments: docCount > 0,
    });
  } catch (err) {
    return handleApiError(err, "GET /api/bookings/[id]");
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    const { id } = await params;
    const body = await readJson(req);
    if (!body || typeof body.status !== "string") {
      return apiError("VALIDATION_ERROR", "Status is required.", 400);
    }

    return await updateBookingStatus(id, body.status, sessionUser);
  } catch (error) {
    return handleApiError(error, "POST /api/bookings/[id]");
  }
}

export const PATCH = POST;

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return apiError("INVALID_ID", "Invalid booking ID.", 400);
    }

    await connectDataBase();
    const existing = await booking.findById(id).select(WITHOUT_PHOTOS);
    if (!existing) {
      return apiError("NOT_FOUND", "Booking not found.", 404);
    }

    const isRenter = existing.user_id?.toString() === sessionUser.id;
    const isProviderOwner = existing.provider_id?.toString() === sessionUser.id;

    if (!isRenter && !isProviderOwner) {
      return apiError("FORBIDDEN", "You do not have permission to delete this booking.", 403);
    }

    // Active, Overdue, Returned and Flagged bookings cannot be deleted (section 2.5)
    if (!isDeletableBookingStatus(existing.Delivery_status)) {
      return apiError(
        "CANNOT_DELETE_ACTIVE",
        "Only Completed, Declined, or Cancelled bookings can be deleted from your list.",
        409
      );
    }

    const mode = new URL(req.url).searchParams.get("as");
    if (isRenter && (mode === "renter" || !isProviderOwner)) {
      if (sessionUser.role === "provider") {
        existing.providerasUserDeleted = true;
      } else {
        existing.userDeleted = true;
      }
    } else if (isProviderOwner) {
      existing.providerDeleted = true;
    }

    await existing.save();

    // The record itself is kept: it is the payment, damage and review history for both sides.
    return NextResponse.json({ message: "Booking removed from your list" });
  } catch (error) {
    return handleApiError(error, "DELETE /api/bookings/[id]");
  }
}
