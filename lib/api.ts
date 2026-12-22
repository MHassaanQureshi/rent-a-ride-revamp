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

// Simple in-memory rate limiter (single instance fallback)
const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, limit = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function getClientKey(request: Request, prefix: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  return `${prefix}:${ip}`;
}
