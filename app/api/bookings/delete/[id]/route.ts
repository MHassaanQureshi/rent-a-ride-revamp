import { NextRequest } from "next/server";
import { DELETE as deleteBooking } from "../../[id]/route";

// Backward-compatible route for legacy /api/bookings/delete/[id] callers
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return deleteBooking(req, context);
}
