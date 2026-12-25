import { NextRequest, NextResponse } from "next/server";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import { WITHOUT_PHOTOS } from "@/lib/bookingRules";
import Review from "@/models/review";
import { apiError, formatZodErrors, handleApiError, isValidObjectId, readJson } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";
import { reviewCreateSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  try {
    await connectDataBase();
    const vehicleId = req.nextUrl.searchParams.get("vehicleId");
    if (!vehicleId || !isValidObjectId(vehicleId)) {
      return apiError("INVALID_ID", "A valid vehicleId is required.", 400);
    }
    const reviews = await Review.find({
      Vehicle_id: vehicleId,
      direction: "renter_to_vehicle",
    }).sort({ createdAt: -1 }).limit(50).lean();
    const count = reviews.length;
    const average = count
      ? reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / count
      : 0;
    return NextResponse.json({
      average: Number(average.toFixed(1)),
      count,
      reviews: reviews.map((item) => ({
        name: item.name || "Renter",
        rating: item.rating,
        review: item.review,
        createdAt: item.createdAt,
      })),
    });
  } catch (err) {
    return handleApiError(err, "GET /api/reviews");
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    const raw = await readJson(req);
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
    const bookingDoc = await bookings.findById(parsed.data.booking_id).select(WITHOUT_PHOTOS).lean<{
      _id: { toString(): string };
      user_id?: { toString(): string };
      Vehicle_id?: { toString(): string };
      provider_id?: { toString(): string };
      Delivery_status: string;
    } | null>();

    if (!bookingDoc) {
      return apiError("NOT_FOUND", "Booking not found.", 404);
    }

    if (bookingDoc.user_id?.toString() !== sessionUser.id) {
      return apiError("FORBIDDEN", "Only the renter of this booking can leave a review.", 403);
    }

    const status = normalizeBookingStatus(bookingDoc.Delivery_status);
    if (status !== BOOKING_STATUSES.COMPLETED) {
      return apiError(
        "INVALID_TRANSITION",
        "You can leave a review only after the booking is completed.",
        409
      );
    }

    const review = await Review.findOneAndUpdate(
      { booking_id: bookingDoc._id, direction: "renter_to_vehicle" },
      {
        $set: {
          Vehicle_id: bookingDoc.Vehicle_id,
          booking_id: bookingDoc._id,
          user_id: sessionUser.id,
          name: sessionUser.name,
          rating: parsed.data.rating,
          review: parsed.data.review,
          direction: "renter_to_vehicle",
          targetUser_id: bookingDoc.provider_id,
        },
      },
      { new: true, upsert: true }
    );

    return NextResponse.json({ message: "Review saved!", data: review }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "POST /api/reviews");
  }
}
