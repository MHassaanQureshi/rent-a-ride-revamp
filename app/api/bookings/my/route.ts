import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import Doc from "@/models/documents";
import Review from "@/models/review";
import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import {
  BOOKING_STATUSES,
  isActiveLifecycleStatus,
  isCancelledStatus,
  isCompletedBookingStatus,
} from "@/lib/constants";
import { WITHOUT_PHOTOS } from "@/lib/bookingRules";
import { syncOverdueAndEnrich } from "@/lib/queries";

export async function GET(request: NextRequest) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    await connectDataBase();

    const deleteFlag =
      sessionUser.role === "provider"
        ? { providerasUserDeleted: { $ne: true } }
        : { userDeleted: { $ne: true } };

    const docs = await bookings
      .find({
        user_id: sessionUser.id,
        ...deleteFlag,
      })
      .select(WITHOUT_PHOTOS)
      .sort({ createdAt: -1 })
      .lean();

    const bookingIds = docs.map((d) => d._id);
    const [uploadedDocs, existingReviews] =
      bookingIds.length > 0
        ? await Promise.all([
            Doc.find({ booking_id: { $in: bookingIds } })
              .select("booking_id")
              .lean(),
            Review.find({ booking_id: { $in: bookingIds }, user_id: sessionUser.id })
              .select("booking_id rating review")
              .lean(),
          ])
        : [[], []];

    const docSet = new Set(uploadedDocs.map((d) => String(d.booking_id)));
    const reviewMap = new Map(existingReviews.map((r) => [String(r.booking_id), r]));

    const synced = await syncOverdueAndEnrich(docs);
    const enriched = synced.map((b) => ({
      ...b,
      hasDocuments: docSet.has(String(b._id)),
      userReview: reviewMap.get(String(b._id)) || null,
    }));

    const statusTab = new URL(request.url).searchParams.get("status")?.toLowerCase();
    const filtered = statusTab
      ? enriched.filter((b) => {
          const s = b.Delivery_status;
          if (statusTab === "upcoming") {
            return (
              s === BOOKING_STATUSES.WAITING_CONFIRMATION ||
              s === BOOKING_STATUSES.WAITING_PAYMENT
            );
          }
          if (statusTab === "active") {
            return isActiveLifecycleStatus(s);
          }
          if (statusTab === "past") {
            return isCompletedBookingStatus(s) || s === BOOKING_STATUSES.DECLINED;
          }
          if (statusTab === "cancelled") {
            return isCancelledStatus(s);
          }
          return true;
        })
      : enriched;

    return NextResponse.json(filtered);
  } catch (err) {
    return handleApiError(err, "GET /api/bookings/my");
  }
}
