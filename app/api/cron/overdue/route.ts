import { NextRequest, NextResponse } from "next/server";
import { connectDataBase } from "@/lib/db";
import { apiError, handleApiError } from "@/lib/api";
import { flagAllOverdueBookings } from "@/lib/queries";

export async function GET(req: NextRequest) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
      return apiError("CRON_UNCONFIGURED", "CRON_SECRET is not configured on the server.", 503);
    }

    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return apiError("UNAUTHORIZED", "Invalid cron authorization.", 401);
    }

    await connectDataBase();
    const result = await flagAllOverdueBookings();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return handleApiError(err, "GET /api/cron/overdue");
  }
}
