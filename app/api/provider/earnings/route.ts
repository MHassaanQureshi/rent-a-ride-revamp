import { NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api";
import { requireProvider } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import { providerNet, providerPayout } from "@/lib/bookingRules";
import { PROVIDER_TERMS } from "@/lib/marketplaceConfig";
import { BOOKING_STATUSES, NON_BLOCKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";

export async function GET() {
  try {
    const { user, response } = await requireProvider();
    if (response || !user) return response!;
    await connectDataBase();
    const all = await bookings.find({ provider_id: user.id }).select("totalprice Delivery_status paymentState priceBreakdown depositDeduction cancellationSettlement").lean();
    let totalEarned = 0;
    let pendingPayouts = 0;
    let completedTrips = 0;
    for (const booking of all as any[]) {
      const status = normalizeBookingStatus(booking.Delivery_status);
      totalEarned += Number(booking.cancellationSettlement?.providerShare || 0);
      if (status === BOOKING_STATUSES.COMPLETED) {
        totalEarned += providerPayout(booking);
        completedTrips += 1;
      } else if (!NON_BLOCKING_STATUSES.includes(status as any)) {
        pendingPayouts += providerNet(booking);
      }
    }
    return NextResponse.json({
      totalEarned: Math.round(totalEarned * 100) / 100,
      pendingPayouts: Math.round(pendingPayouts * 100) / 100,
      completedTrips,
      feePercent: PROVIDER_TERMS.feePercent,
    });
  } catch (error) {
    return handleApiError(error, "GET /api/provider/earnings");
  }
}
