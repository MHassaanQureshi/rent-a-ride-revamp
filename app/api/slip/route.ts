import { connectDataBase } from "@/lib/db";
import Doc from "@/models/documents";
import bookings from "@/models/booking";
import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, isValidObjectId } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { slipUploadSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const { user: sessionUser, response } = await requireSession();
    if (response || !sessionUser) return response!;

    await connectDataBase();
    const raw = await req.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return apiError("INVALID_BODY", "Invalid request body.", 400);
    }

    const parsed = slipUploadSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please upload valid document images.",
        400,
        formatZodErrors(parsed.error.issues)
      );
    }

    const { booking_id, Vehicle_id, image } = parsed.data;
    if (!isValidObjectId(booking_id)) {
      return apiError("INVALID_ID", "Invalid booking ID.", 400);
    }

    const targetBooking = await bookings.findById(booking_id).lean<{
      user_id?: { toString(): string };
      Vehicle_id?: { toString(): string };
    } | null>();

    if (!targetBooking) {
      return apiError("NOT_FOUND", "Booking not found.", 404);
    }

    if (targetBooking.user_id?.toString() !== sessionUser.id) {
      return apiError(
        "FORBIDDEN",
        "Only the renter of this booking can upload payment documents.",
        403
      );
    }

    const files = image.map((url) => ({ url, kind: "slip" as const }));
    const carId =
      Vehicle_id && isValidObjectId(Vehicle_id)
        ? Vehicle_id
        : targetBooking.Vehicle_id?.toString();

    const existingDoc = await Doc.findOne({ booking_id });
    if (existingDoc) {
      existingDoc.image = [...(existingDoc.image || []), ...image];
      existingDoc.files = [...(existingDoc.files || []), ...files];
      existingDoc.uploadedBy = sessionUser.id;
      await existingDoc.save();
      return NextResponse.json({ message: "updated", data: existingDoc });
    }

    const slipdata = await Doc.create({
      booking_id,
      car_id: carId,
      image,
      files,
      uploadedBy: sessionUser.id,
    });

    return NextResponse.json({ message: "created", data: slipdata }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/slip");
  }
}
