import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import EscrowPayment from "@/models/escrowpayment";
import { handleApiError } from "@/lib/api";
import { MARKETPLACE_CONFIG } from "@/lib/marketplaceConfig";

export async function GET(request: NextRequest) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    await connectDataBase();
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const filter: Record<string, unknown> = {};
    if (search) {
      filter.$or = [
        { bookingNumber: { $regex: search, $options: "i" } },
        { vehicle_name: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } },
      ];
    }
    const [docs, escrow] = await Promise.all([
      bookings.find(filter).sort({ createdAt: -1 }).limit(250).lean(),
      EscrowPayment.find({}).lean(),
    ]);
    const held = escrow
      .filter((item: any) => item.state === "held_in_escrow")
      .reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0);
    const waiting = docs.filter((item: any) => item.Delivery_status === "Completed").length;
    const platformFees = docs
      .filter((item: any) => item.Delivery_status === "Completed")
      .reduce((sum: number, item: any) => sum + Number(item.priceBreakdown?.platformFee || 0), 0);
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
      })),
    });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/bookings");
  }
}
