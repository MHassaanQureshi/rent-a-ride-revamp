import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { loadBookingWithAccess } from "@/lib/queries";
import { BOOKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";
import { createNotification } from "@/lib/notify";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    const { id } = await params;
    const { doc, isProviderOwner, response: accessResponse } = await loadBookingWithAccess(id, user);
    if (accessResponse || !doc) return accessResponse!;
    if (!isProviderOwner) return apiError("FORBIDDEN", "Only the vehicle provider can accept this booking.", 403);
    if (normalizeBookingStatus(doc.Delivery_status) !== BOOKING_STATUSES.WAITING_CONFIRMATION) {
      return apiError("INVALID_TRANSITION", "This booking is no longer waiting for approval.", 409);
    }
    if (doc.requestExpiresAt && new Date(doc.requestExpiresAt).getTime() <= Date.now()) {
      doc.Delivery_status = BOOKING_STATUSES.DECLINED;
      doc.statusHistory = [...(doc.statusHistory || []), { status: BOOKING_STATUSES.DECLINED, at: new Date(), by: "system", note: "Request expired after 24 hours." }];
      await doc.save();
      return apiError("REQUEST_EXPIRED", "This booking request has expired.", 409);
    }
    doc.Delivery_status = BOOKING_STATUSES.WAITING_PAYMENT;
    doc.statusHistory = [...(doc.statusHistory || []), { status: BOOKING_STATUSES.WAITING_PAYMENT, at: new Date(), by: "provider", note: "Provider accepted the booking." }];
    await doc.save();
    await createNotification(doc.user_id.toString(), "booking_accepted", "Booking accepted", `${doc.vehicle_name} booking was accepted.`, `/dashboard/user`, doc._id.toString());
    return NextResponse.json({ message: "Booking accepted.", updatedBooking: { _id: doc._id, Delivery_status: doc.Delivery_status } });
  } catch (error) {
    return handleApiError(error, "POST /api/bookings/[id]/accept");
  }
}
