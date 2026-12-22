import { NextRequest, NextResponse } from "next/server";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import Review from "@/models/review";
import { apiError, formatZodErrors, handleApiError, isValidObjectId } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";
import { reviewCreateSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    const raw = await req.json().catch(() => null);
    const parsed = reviewCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please provide a valid rating and review.",
        400,
        formatZodErrors(parsed.error.issues)
      );
    }

    if (!isValidObjectId(parsed.data.booking_id)) {
      return apiError("INVALID_ID", "Invalid booking ID.", 400);
    }

    await connectDataBase();
    const bookingDoc = await bookings.findById(parsed.data.booking_id).lean<{
      _id: { toString(): string };
      user_id?: { toString(): string };
      Vehicle_id?: { toString(): string };
      Delivery_status: string;
    } | null>();

    if (!bookingDoc) {
      return apiError("NOT_FOUND", "Booking not found.", 404);
    }

    if (bookingDoc.user_id?.toString() !== sessionUser.id) {
      return apiError("FORBIDDEN", "Only the renter of this booking can leave a review.", 403);
    }

    const status = normalizeBookingStatus(bookingDoc.Delivery_status);
    if (status !== BOOKING_STATUSES.COMPLETED && status !== BOOKING_STATUSES.RECEIVED) {
      return apiError(
        "INVALID_TRANSITION",
        "You can leave a review only after the booking is completed.",
        409
      );
    }

    const review = await Review.findOneAndUpdate(
      { booking_id: bookingDoc._id, user_id: sessionUser.id },
      {
        $set: {
          Vehicle_id: bookingDoc.Vehicle_id,
          booking_id: bookingDoc._id,
          user_id: sessionUser.id,
          name: sessionUser.name,
          rating: parsed.data.rating,
          review: parsed.data.review,
        },
      },
      { new: true, upsert: true }
    );

    return NextResponse.json({ message: "Review saved!", data: review }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "POST /api/reviews");
  }
}
