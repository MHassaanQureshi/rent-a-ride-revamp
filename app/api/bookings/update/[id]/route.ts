import { NextRequest } from "next/server";
import { apiError, handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { updateBookingStatus } from "@/lib/queries";

// Backward-compatible route for legacy /api/bookings/update/[id] callers
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    const { id } = await params;
    const body = await req.json().catch(() => null);
    if (!body || typeof body.status !== "string") {
      return apiError("VALIDATION_ERROR", "Status is required.", 400);
    }

    return await updateBookingStatus(id, body.status, sessionUser);
  } catch (error) {
    return handleApiError(error, "POST /api/bookings/update/[id]");
  }
}
