import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { DatabaseConfigError } from "./db";

export function apiError(
  code: string,
  message: string,
  status: number,
  fields?: Record<string, string>
) {
  return NextResponse.json(
    {
      error: { code, message, ...(fields ? { fields } : {}) },
      message,
    },
    { status }
  );
}

export function handleApiError(err: unknown, context = "API request") {
  if (err instanceof DatabaseConfigError) {
    console.error(`[${context}] DB config missing:`, err.message);
    return apiError(
      "DB_UNCONFIGURED",
      "Database is not configured on the server. Please check MONGODB_URL.",
      503
    );
  }

  if (err instanceof Error) {
    if (
      err.name === "MongooseServerSelectionError" ||
      err.name === "MongoNetworkError" ||
      err.message.includes("ECONNREFUSED") ||
      err.message.includes("ENOTFOUND")
    ) {
      console.error(`[${context}] DB connection failed:`, err.message);
      return apiError(
        "DB_UNAVAILABLE",
        "Unable to reach the database right now. Please try again shortly.",
        503
      );
    }

    if (err.name === "VersionError") {
      return apiError("CONFLICT", "This booking was just changed by someone else. Refresh and try again.", 409);
    }
    if (err.message === "VEHICLE_BUSY") {
      return apiError("VEHICLE_BUSY", "Someone else is booking this vehicle right now. Please try again.", 409);
    }
    if (err.message === "BODY_TOO_LARGE" || /BSONObj size|larger than the maximum size|offset.*out of range/i.test(err.message)) {
      return apiError("TOO_LARGE", "These files are too large together. Please use fewer or smaller photos.", 413);
    }

    if (err.name === "CastError") {
      return apiError("INVALID_ID", "Invalid identifier format.", 400);
    }
  }

  console.error(`[${context}] Unexpected error:`, err);
  return apiError("SERVER_ERROR", "Something went wrong. Please try again later.", 500);
}

export function isValidObjectId(id: string | undefined | null): id is string {
  return Boolean(id && mongoose.Types.ObjectId.isValid(id));
}

export function formatZodErrors(issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>) {
  const fields: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.join(".") || "form";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

/**
 * Reads a JSON body, refusing anything over `maxBytes` while it streams in, so a huge
 * request cannot exhaust server memory (handleApiError answers 413). Invalid JSON gives null.
 */
export async function readJson(request: Request, maxBytes = 200_000): Promise<any> {
  if (Number(request.headers.get("content-length") || 0) > maxBytes) throw new Error("BODY_TOO_LARGE");
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new Error("BODY_TOO_LARGE");
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
}

/** Upload routes carry base64 photos and need a larger limit. */
export const MAX_UPLOAD_BYTES = 13_000_000;
