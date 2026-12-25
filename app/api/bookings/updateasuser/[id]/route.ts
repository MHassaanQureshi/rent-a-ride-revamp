import { NextRequest } from "next/server";
import { DELETE as deleteBooking } from "../../[id]/route";

// Backward-compatible route for removing your own booking as the renter
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const url = new URL(req.url);
  url.searchParams.set("as", "renter");
  return deleteBooking(new NextRequest(url, { headers: req.headers }), context);
}
