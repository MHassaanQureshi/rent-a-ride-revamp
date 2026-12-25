import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/authz";
import { escapeRegex } from "@/lib/constants";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import EscrowPayment from "@/models/escrowpayment";
import { handleApiError } from "@/lib/api";

import { HELD_PAYMENT_STATES, platformEarnings, providerPayout, WITHOUT_PHOTOS } from "@/lib/bookingRules";

export async function GET(request: NextRequest) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    await connectDataBase();
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const filter: Record<string, unknown> = {};
    if (search) {
      filter.$or = [
        { bookingNumber: { $regex: escapeRegex(search), $options: "i" } },
        { vehicle_name: { $regex: escapeRegex(search), $options: "i" } },
        { name: { $regex: escapeRegex(search), $options: "i" } },
      ];
    }
    const [docs, escrow] = await Promise.all([
      bookings.find(filter).select(WITHOUT_PHOTOS).sort({ createdAt: -1 }).limit(250).lean(),
      EscrowPayment.find({}).lean(),
    ]);
    const held = escrow
      .filter((item: any) => HELD_PAYMENT_STATES.includes(item.state))
      .reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0);
    const waiting = docs.filter((item: any) => item.Delivery_status === "Completed" && HELD_PAYMENT_STATES.includes(item.paymentState)).length;
    const platformFees = docs.reduce(
      (sum: number, item: any) =>
        sum +
        (item.Delivery_status === "Completed" ? platformEarnings(item) : 0) +
        Number(item.cancellationSettlement?.platformShare || 0),
      0
    );
    return NextResponse.json({
      summary: { heldSafely: held, platformFeesEarned: platformFees, payoutsWaiting: waiting },
      bookings: docs.map((item: any) => ({
        _id: item._id.toString(),
        bookingNumber: item.bookingNumber,
        vehicleName: item.vehicle_name,
        customerName: item.name,
        status: item.Delivery_status,
        paymentState: item.paymentState || "unpaid",
        totalprice: item.totalprice,
        priceBreakdown: item.priceBreakdown,
        providerPayout: item.cancellationSettlement?.refund !== undefined ? item.cancellationSettlement.providerShare : providerPayout(item),
        refund: item.cancellationSettlement?.refund,
      })),
    });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/bookings");
  }
}
