import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/authz";
import { escapeRegex } from "@/lib/constants";
import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import { handleApiError } from "@/lib/api";

export async function GET(request: NextRequest) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    await connectDataBase();
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const filter: Record<string, unknown> = {};
    if (search) {
      filter.$or = [
        { name: { $regex: escapeRegex(search), $options: "i" } },
        { model: { $regex: escapeRegex(search), $options: "i" } },
      ];
    }
    const vehicles = await Vehicle.find(filter).sort({ createdAt: -1 }).limit(250).lean();
    return NextResponse.json(vehicles.map((item: any) => ({
      _id: item._id.toString(),
      name: item.name,
      model: item.model,
      city: item.city,
      availability: item.availability,
      docVerificationStatus: item.docVerificationStatus,
      featured: Boolean(item.featured),
      provider_id: item.provider_id?.toString(),
      image: Array.isArray(item.image) ? item.image : [],
      registrationDocs: Array.isArray(item.registrationDocs) ? item.registrationDocs : [],
      price: item.price,
    })));
  } catch (error) {
    return handleApiError(error, "GET /api/admin/vehicles");
  }
}
