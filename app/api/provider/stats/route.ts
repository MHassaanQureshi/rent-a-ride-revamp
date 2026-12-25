import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { requireProvider } from "@/lib/authz";
import { BOOKING_STATUSES } from "@/lib/constants";
import { providerNet } from "@/lib/bookingRules";
import { syncOverdueAndEnrich } from "@/lib/queries";

export async function GET() {
  try {
    const { user: sessionUser, response } = await requireProvider();
    if (response || !sessionUser) return response!;

    await connectDataBase();
    const [vehiclesCount, receivedRaw] = await Promise.all([
      Vehicle.countDocuments({ provider_id: sessionUser.id }),
      bookings
        .find({ provider_id: sessionUser.id, providerDeleted: { $ne: true } })
        .select("Delivery_status totalprice priceBreakdown endDate returnDueAt returnedAt overdueAt overdueFlaggedAt remainingBalanceStatus")
        .lean(),
    ]);

    const received = await syncOverdueAndEnrich(receivedRaw);

    let pendingRequests = 0;
    let activeBookings = 0;
    let overdueCount = 0;
    let completedBookings = 0;
    let earnings = 0;

    for (const b of received) {
      const s = b.Delivery_status;
      if (
        s === BOOKING_STATUSES.WAITING_CONFIRMATION ||
        s === BOOKING_STATUSES.WAITING_PAYMENT
      ) {
        pendingRequests += 1;
      } else if (s === BOOKING_STATUSES.OVERDUE) {
        overdueCount += 1;
        activeBookings += 1;
      } else if (
        s === BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY ||
        s === BOOKING_STATUSES.DELIVERED ||
        s === BOOKING_STATUSES.ACTIVE ||
        s === BOOKING_STATUSES.RETURNED ||
        s === BOOKING_STATUSES.DAMAGED
      ) {
        activeBookings += 1;
      } else if (s === BOOKING_STATUSES.COMPLETED || s === BOOKING_STATUSES.RECEIVED) {
        completedBookings += 1;
        earnings += providerNet(b as Parameters<typeof providerNet>[0]);
      }
    }

    return NextResponse.json({
      vehiclesListed: vehiclesCount,
      pendingRequests,
      activeBookings,
      overdueCount,
      completedBookings,
      earnings: Math.round(earnings * 100) / 100,
    });
  } catch (err) {
    return handleApiError(err, "GET /api/provider/stats");
  }
}
