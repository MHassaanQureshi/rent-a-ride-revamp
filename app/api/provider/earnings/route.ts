import { NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api";
import { requireProvider } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import { BOOKING_STATUSES, NON_BLOCKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";

export async function GET() {
  try {
    const { user, response } = await requireProvider();
    if (response || !user) return response!;
    await connectDataBase();
    const all = await bookings.find({ provider_id: user.id }).select("totalprice Delivery_status").lean();
    let totalEarned = 0;
    let pendingPayouts = 0;
    let completedTrips = 0;
    for (const booking of all) {
      const status = normalizeBookingStatus(booking.Delivery_status);
      const amount = Number(booking.totalprice || 0);
      if (status === BOOKING_STATUSES.COMPLETED) {
        totalEarned += amount;
        completedTrips += 1;
      } else if (!NON_BLOCKING_STATUSES.includes(status as any)) {
        pendingPayouts += amount;
      }
    }
    return NextResponse.json({ totalEarned, pendingPayouts, completedTrips });
  } catch (error) {
    return handleApiError(error, "GET /api/provider/earnings");
  }
}
