import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, readJson, MAX_UPLOAD_BYTES } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import { verificationUploadSchema } from "@/lib/validation";

import { rateLimit } from "@/lib/rateLimit";

export async function GET() {
  try {
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    await connectDataBase();
    const doc = await User.findById(user.id).select(
      "verificationStatus verificationDocs verificationSubmittedAt verificationReviewedAt verificationNote"
    ).lean();
    if (!doc) return apiError("NOT_FOUND", "User not found.", 404);
    return NextResponse.json(doc);
  } catch (error) {
    return handleApiError(error, "GET /api/verification/me");
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user, response } = await requireSession();
    if (response || !user) return response!;
    if (!(await rateLimit(`verification_upload:${user.id}`, 5, 60_000))) {
      return apiError("RATE_LIMITED", "Too many verification uploads. Please wait.", 429);
    }
    const raw = await readJson(request, MAX_UPLOAD_BYTES);
    const parsed = verificationUploadSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Please upload valid verification documents.", 400, formatZodErrors(parsed.error.issues));
    }

    await connectDataBase();
    const roleLicense = await User.findById(user.id).select("role").lean<{ role: string } | null>();
    if (roleLicense?.role === "user" && !parsed.data.licenseFront && !parsed.data.licenseBack) {
      return apiError("VALIDATION_ERROR", "Driving license front and back are required for renter verification.", 400);
    }
    if (roleLicense?.role === "user" && (!parsed.data.licenseFront || !parsed.data.licenseBack)) {
      return apiError("VALIDATION_ERROR", "Driving license front and back are required for renter verification.", 400);
    }
    const toRecord = (document: { url: string; expiryDate: string } | undefined) =>
      document
        ? { url: document.url, expiryDate: new Date(`${document.expiryDate}T23:59:59.999Z`), status: "pending_review" as const }
        : "";

    const doc = await User.findByIdAndUpdate(
      user.id,
      {
        $set: {
          verificationStatus: "pending_review",
          verificationDocs: {
            cnicFront: toRecord(parsed.data.cnicFront),
            cnicBack: toRecord(parsed.data.cnicBack),
            licenseFront: toRecord(parsed.data.licenseFront),
            licenseBack: toRecord(parsed.data.licenseBack),
          },
          verificationSubmittedAt: new Date(),
          verificationReviewedAt: null,
          verificationNote: "",
        },
      },
      { new: true }
    ).select("verificationStatus verificationDocs verificationSubmittedAt verificationReviewedAt verificationNote");

    return NextResponse.json(doc);
  } catch (error) {
    return handleApiError(error, "POST /api/verification/me");
  }
}
