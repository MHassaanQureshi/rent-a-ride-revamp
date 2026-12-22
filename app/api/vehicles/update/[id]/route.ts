import { NextRequest } from "next/server";
import { PATCH as patchVehicle } from "../../[id]/route";

// Backward-compatible route for legacy /api/vehicles/update/[id] callers
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return patchVehicle(req, context);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return patchVehicle(req, context);
}
