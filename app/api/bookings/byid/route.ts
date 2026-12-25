import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import Doc from "@/models/documents";
import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { requireProvider } from "@/lib/authz";
import { normalizeBookingStatus } from "@/lib/constants";
import { syncOverdueAndEnrich } from "@/lib/queries";
import { WITHOUT_PHOTOS, hideRenterContact } from "@/lib/bookingRules";

export async function GET(request: NextRequest) {
  try {
    const { user: sessionUser, response } = await requireProvider();
    if (response || !sessionUser) return response!;

    await connectDataBase();

    const docs = await bookings
      .find({
        provider_id: sessionUser.id,
        providerDeleted: { $ne: true },
      })
      .select(WITHOUT_PHOTOS)
      .sort({ createdAt: -1 })
      .lean();

    const bookingIds = docs.map((d) => d._id);
    const uploadedDocs =
      bookingIds.length > 0
        ? await Doc.find({ booking_id: { $in: bookingIds } })
            .select("booking_id")
            .lean()
        : [];
    const docSet = new Set(uploadedDocs.map((d) => String(d.booking_id)));

    const synced = await syncOverdueAndEnrich(docs);
    const enriched = synced.map((b) => ({
      ...hideRenterContact(b),
      hasDocuments: docSet.has(String(b._id)),
    }));

    const statusFilter = new URL(request.url).searchParams.get("status")?.trim();
    const filtered =
      statusFilter && statusFilter !== "all"
        ? enriched.filter(
            (b) => normalizeBookingStatus(b.Delivery_status) === normalizeBookingStatus(statusFilter)
          )
        : enriched;

    return NextResponse.json(filtered);
  } catch (err) {
    return handleApiError(err, "GET /api/bookings/byid");
  }
}
