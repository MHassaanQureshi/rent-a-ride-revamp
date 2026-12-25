import { NextRequest, NextResponse } from "next/server";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import { WITHOUT_PHOTOS } from "@/lib/bookingRules";
import Review from "@/models/review";
import { apiError, formatZodErrors, handleApiError, isValidObjectId, readJson } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";
import { reviewCreateSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;
    const parsed = reviewCreateSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Please provide a valid rating and review.", 400, formatZodErrors(parsed.error.issues));
    }
    if (!isValidObjectId(parsed.data.booking_id)) {
      return apiError("INVALID_ID", "Invalid booking ID.", 400);
    }
    await connectDataBase();
    const booking = await bookings.findById(parsed.data.booking_id).select(WITHOUT_PHOTOS).lean<{
      _id: { toString(): string };
      provider_id: { toString(): string };
      user_id: { toString(): string };
      Vehicle_id: { toString(): string };
      Delivery_status: string;
    } | null>();
    if (!booking) return apiError("NOT_FOUND", "Booking not found.", 404);
    if (booking.provider_id.toString() !== sessionUser.id) {
      return apiError("FORBIDDEN", "Only the vehicle provider can review this renter.", 403);
    }
    if (normalizeBookingStatus(booking.Delivery_status) !== BOOKING_STATUSES.COMPLETED) {
      return apiError("INVALID_TRANSITION", "The renter can be reviewed only after the trip is completed.", 409);
    }

    const review = await Review.findOneAndUpdate(
      { booking_id: booking._id, direction: "provider_to_renter" },
      {
        $set: {
          Vehicle_id: booking.Vehicle_id,
          booking_id: booking._id,
          user_id: sessionUser.id,
          targetUser_id: booking.user_id,
          name: sessionUser.name,
          rating: parsed.data.rating,
          review: parsed.data.review,
          direction: "provider_to_renter",
        },
      },
      { new: true, upsert: true }
    );
    return NextResponse.json({ message: "Renter review saved!", data: review }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/reviews/renter");
  }
}
