import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, readJson, MAX_UPLOAD_BYTES } from "@/lib/api";
import { requireProvider } from "@/lib/authz";
import { queryVehicles } from "@/lib/queries";
import { vehicleCreateSchema } from "@/lib/validation";
import { toBasePricing, toPriceInput } from "@/lib/pricing";

export async function GET(request: NextRequest) {
  try {
    await connectDataBase();
    const url = new URL(request.url);
    const vehicles = await queryVehicles(url.searchParams);
    return NextResponse.json(vehicles, { status: 200 });
  } catch (err) {
    return handleApiError(err, "GET /api/vehicles");
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user: sessionUser, response } = await requireProvider();
    if (response || !sessionUser) return response!;

    await connectDataBase();
    const raw = await readJson(request, MAX_UPLOAD_BYTES);
    if (!raw || typeof raw !== "object") {
      return apiError("INVALID_BODY", "Invalid request body.", 400);
    }

    const parsed = vehicleCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please check all vehicle details.",
        400,
        formatZodErrors(parsed.error.issues)
      );
    }

    const pricing = toBasePricing(parsed.data, parsed.data.inputCurrency);
    if (Object.keys(pricing.errors).length) {
      return apiError("VALIDATION_ERROR", Object.values(pricing.errors)[0], 400, pricing.errors);
    }

    const vehicle = await Vehicle.create({
      name: parsed.data.name,
      model: parsed.data.model,
      fuel_type: parsed.data.fuel_type,
      color: parsed.data.color,
      description: parsed.data.description,
      ...pricing.base,
      priceInput: toPriceInput(pricing),
      Vehicletype: parsed.data.Vehicletype,
      fromavailabilityDate: parsed.data.fromavailabilityDate,
      toavailabilityDate: parsed.data.toavailabilityDate,
      availability: parsed.data.availability || "Yes",
      address: parsed.data.address || "",
      city: parsed.data.city || "",
      image: parsed.data.image,
      provider_id: sessionUser.id,
      driverMode: parsed.data.driverMode,
      bookingMode: parsed.data.bookingMode,
      cancellationPolicy: parsed.data.cancellationPolicy,
    });

    return NextResponse.json(
      { message: "created", data: vehicle },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "POST /api/vehicles");
  }
}
