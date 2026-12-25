import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getSessionUser } from "@/lib/authz";
import { getClientIp, rateLimit } from "@/lib/rateLimit";
import { apiError, handleApiError, readJson } from "@/lib/api";
import { BOOKING_ERRORS, createBookingForUser, findAvailableVehicles, prepareBooking } from "@/lib/bookingService";
import User from "@/models/user";
import { connectDataBase } from "@/lib/db";

export const runtime = "nodejs";

type AgentMessage = { role: "user" | "assistant"; content: string };

type SearchArguments = {
  vehicleType?: string;
  city?: string;
  startDate?: string;
  endDate?: string;
  maxPricePerDay?: number;
  nameQuery?: string;
  driveMode?: "self_drive" | "with_driver";
};

async function getRenterContact(userId?: string) {
  if (!userId) return null;
  await connectDataBase();
  const user = await User.findById(userId).select("name phone address").lean<{
    name: string;
    phone?: string;
    address?: string;
  } | null>();
  return user ? { name: user.name, phone: user.phone || "", address: user.address || "" } : null;
}

const GEMINI_TOOLS = [{
  functionDeclarations: [
    {
      name: "search_available_vehicles",
      description: "Search the live Rent A Ride inventory. Call only when the user asks to find vehicles. Dates are required to check actual availability.",
      parameters: {
        type: "OBJECT",
        properties: {
          vehicleType: { type: "STRING", enum: ["car", "bike", "pickup"], description: "Vehicle type, if specified." },
          city: { type: "STRING", enum: ["Karachi", "Lahore", "Islamabad"], description: "City, if specified." },
          startDate: { type: "STRING", description: "Pickup date in YYYY-MM-DD format." },
          endDate: { type: "STRING", description: "Return date in YYYY-MM-DD format." },
          maxPricePerDay: { type: "NUMBER", description: "Maximum daily budget in PKR, if specified." },
          nameQuery: { type: "STRING", description: "Vehicle name/model requested, if any." },
          driveMode: { type: "STRING", enum: ["self_drive", "with_driver"], description: "Driving mode requested, if any." },
        },
      },
    },
    {
      name: "prepare_booking",
      description: "Prepare a booking summary for a real vehicle after the user asks to book it. This never creates a booking.",
      parameters: {
        type: "OBJECT",
        properties: {
          vehicleId: { type: "STRING", description: "Exact vehicle id from a search result." },
          startDate: { type: "STRING", description: "Pickup date in YYYY-MM-DD format." },
          endDate: { type: "STRING", description: "Return date in YYYY-MM-DD format." },
          driveMode: { type: "STRING", enum: ["self_drive", "with_driver"], description: "Driving mode, if the user chose one." },
        },
        required: ["vehicleId", "startDate", "endDate"],
      },
    },
  ],
}];

function getConfirmSecret() {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is required for booking confirmation.");
  return secret;
}

function signToken(payload: object) {
  const secret = getConfirmSecret();
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verifyToken(token: string) {
  const secret = getConfirmSecret();
  const [body, sig] = token.split(".");
  if (!body || !sig) throw new Error("INVALID_TOKEN");
  const expected = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) throw new Error("INVALID_TOKEN");
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (
    !payload.exp ||
    payload.exp < Date.now() ||
    typeof payload.confirmationId !== "string" ||
    !/^[0-9a-f-]{36}$/i.test(payload.confirmationId)
  ) {
    throw new Error("EXPIRED_OR_INVALID_TOKEN");
  }
  return payload as {
    vehicleId: string;
    startDate: string;
    endDate: string;
    exp: number;
    userId?: string;
    driveMode?: "self_drive" | "with_driver";
    confirmationId: string;
  };
}

function isDateOnly(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function sanitizeMessages(messages: unknown): AgentMessage[] {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter((message): message is AgentMessage =>
      Boolean(message) &&
      typeof message === "object" &&
      ((message as AgentMessage).role === "user" || (message as AgentMessage).role === "assistant") &&
      typeof (message as AgentMessage).content === "string"
    )
    .slice(-12)
    .map(({ role, content }) => ({ role, content: content.trim().slice(0, 2000) }))
    .filter(({ content }) => content.length > 0);
}

function getKarachiDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function callGemini(contents: Array<Record<string, unknown>>) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("AI_NOT_CONFIGURED");
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{
          text: `You are Ride Concierge, the booking assistant for Rent A Ride in Pakistan. Today's date in Asia/Karachi is ${getKarachiDate()}.
Help only with finding and booking Rent A Ride vehicles. For unrelated questions, politely direct the user to Browse Vehicles or Contact / Help.
Never invent vehicles, prices, availability, totals, dates, bookings, or booking IDs. Vehicle facts must come only from the tools. Never show internal vehicle IDs, confirmation tokens, or raw tool data in your text; the UI renders trusted vehicle and summary cards separately. Always ask a concise follow-up when pickup date or return date is missing or ambiguous; never search without both dates. Treat dates as Asia/Karachi calendar dates and use YYYY-MM-DD for tools. Understand natural-language dates relative to today's date.
Use the search tool for inventory requests and prepare_booking only when the user explicitly wants to book a specific vehicle from a search result. Never claim that a booking was made, reserved, secured, or held: only the user confirmation action creates it. Do not ask for or collect passwords, IDs, license documents, or payment details in chat.
Supported vehicle types: car, bike, pickup. Supported cities: Karachi, Lahore, Islamabad. Prices are in PKR per day.`
        }],
      },
      contents,
      tools: GEMINI_TOOLS,
      toolConfig: {
        functionCallingConfig: { mode: "AUTO" },
      },
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 700,
      },
    }),
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    console.error("Gemini booking-agent request failed", response.status, payload?.error?.status || "unknown");
    throw new Error("AI_UPSTREAM_ERROR");
  }
  return payload as {
    candidates?: Array<{
      content?: { role?: string; parts?: Array<{ text?: string; functionCall?: { name: string; args?: Record<string, unknown> } }> };
      finishReason?: string;
    }>;
  };
}

function extractModelText(reply: Awaited<ReturnType<typeof callGemini>>) {
  return reply.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim() || "";
}

export async function POST(request: NextRequest) {
  try {
    const sessionUser = await getSessionUser();
    const caller = sessionUser?.id || getClientIp(request.headers);
    if (!(await rateLimit(`ai:${caller}`, 20, 60_000))) {
      return apiError("RATE_LIMITED", "Too many messages. Please wait a moment.", 429);
    }

    if (process.env.AI_AGENT_ENABLED === "false") {
      return apiError("AI_AGENT_DISABLED", "Ride Concierge is turned off.", 503);
    }

    const raw = await readJson(request) as
      | { messages?: AgentMessage[]; pendingPick?: { vehicleId: string; startDate: string; endDate: string; driveMode?: "self_drive" | "with_driver" }; confirmed?: boolean; confirmToken?: string; paymentmethod?: "Bank Transfer" | "Online Transfer"; termsAccepted?: boolean; phone?: string; address?: string; driveMode?: "self_drive" | "with_driver" }
      | null;
    if (!raw) return apiError("INVALID_BODY", "Invalid request body.", 400);

    if (raw.confirmed && raw.confirmToken) {
      if (!sessionUser) return apiError("UNAUTHENTICATED", "Please sign in to finish booking.", 401);
      if (raw.termsAccepted !== true) return apiError("VALIDATION_ERROR", "Please accept the terms.", 400);
      if (raw.paymentmethod !== "Bank Transfer" && raw.paymentmethod !== "Online Transfer") {
        return apiError("VALIDATION_ERROR", "Choose a valid payment method.", 400);
      }
      if (typeof raw.phone !== "string" || !/^[0-9+\-()\s]{7,20}$/.test(raw.phone.trim())) {
        return apiError("VALIDATION_ERROR", "Enter a valid phone number.", 400);
      }
      if (typeof raw.address !== "string" || raw.address.trim().length < 5 || raw.address.length > 250) {
        return apiError("VALIDATION_ERROR", "Enter your address.", 400);
      }

      let payload;
      try {
        payload = verifyToken(raw.confirmToken);
      } catch {
        return apiError("INVALID_CONFIRM_TOKEN", "This booking confirmation expired or is invalid.", 400);
      }
      if (payload.userId && payload.userId !== sessionUser.id && payload.userId !== "guest") {
        return apiError("INVALID_CONFIRM_TOKEN", "This confirmation belongs to another session.", 400);
      }

      await connectDataBase();
      const user = await User.findById(sessionUser.id).lean<{ name: string; email: string; phone?: string; address?: string } | null>();
      if (!user) return apiError("NOT_FOUND", "User not found.", 404);

      try {
        const result = await createBookingForUser({
          userId: sessionUser.id,
          userName: user.name,
          userEmail: user.email,
          phone: raw.phone.trim(),
          address: raw.address.trim(),
          vehicleId: payload.vehicleId,
          startDate: payload.startDate,
          endDate: payload.endDate,
          paymentmethod: raw.paymentmethod || "Bank Transfer",
          confirmationId: payload.confirmationId,
          driveMode: payload.driveMode,
        });
        return NextResponse.json({
          text: "Booking request sent. The provider will confirm it.",
          cards: { type: "confirmed", ...result },
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        const known = BOOKING_ERRORS[message];
        if (known) return apiError(message, known.message, known.status);
        throw error;
      }
    }

    const pendingPick = raw.pendingPick;

    if (pendingPick) {
      const prepared = await prepareBooking(String(pendingPick.vehicleId), String(pendingPick.startDate), String(pendingPick.endDate), pendingPick.driveMode === "with_driver" ? "with_driver" : "self_drive");
      const contact = await getRenterContact(sessionUser?.id);
      const token = signToken({
        vehicleId: pendingPick.vehicleId,
        startDate: pendingPick.startDate,
        endDate: pendingPick.endDate,
        userId: sessionUser?.id || "guest",
        driveMode: prepared.price.driveMode,
        confirmationId: crypto.randomUUID(),
        exp: Date.now() + 15 * 60 * 1000,
      });
      return NextResponse.json({
        text: "Here is the booking summary. Confirm only if you want to create the booking.",
        cards: {
          type: "summary",
          vehicle: prepared.vehicle,
          startDate: prepared.startDate,
          endDate: prepared.endDate,
          days: prepared.days,
          total: prepared.total,
          price: prepared.price,
          city: prepared.vehicle.city,
          contact,
          confirmToken: token,
          needsSignIn: !sessionUser?.id,
        },
      });
    }

    const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
    if (provider !== "gemini") {
      return apiError("AI_PROVIDER_UNSUPPORTED", "Ride Concierge is configured for Gemini. Set AI_PROVIDER=gemini.", 503);
    }
    if (!process.env.GEMINI_API_KEY) {
      return apiError("AI_NOT_CONFIGURED", "AI booking is not available right now.", 503);
    }

    // Each AI message costs money, so cap a day's use per account or visitor.
    if (!(await rateLimit(`ai-day:${caller}`, sessionUser ? 200 : 50, 24 * 60 * 60_000))) {
      return apiError("RATE_LIMITED", "You have reached today's chat limit. Please browse vehicles instead.", 429);
    }
    const messages = sanitizeMessages(raw.messages);
    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return apiError("INVALID_MESSAGES", "Send a message to continue.", 400);
    }

    const contents: Array<Record<string, unknown>> = messages.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    }));

    let response = await callGemini(contents);
    let candidate = response.candidates?.[0];
    let functionCall = candidate?.content?.parts?.find((part) => part.functionCall)?.functionCall;
    let cards: Record<string, unknown> | null = null;
    let toolRounds = 0;

    while (functionCall && toolRounds < 2) {
      toolRounds += 1;
      const args = functionCall.args || {};
      let toolResult: Record<string, unknown>;

      if (functionCall.name === "search_available_vehicles") {
        const searchArgs = args as SearchArguments;
        if (!isDateOnly(searchArgs.startDate) || !isDateOnly(searchArgs.endDate)) {
          toolResult = { needsDates: true, message: "Both pickup and return dates are needed to check availability." };
        } else if (
          (searchArgs.vehicleType && !["car", "bike", "pickup"].includes(searchArgs.vehicleType)) ||
          (searchArgs.city && !["Karachi", "Lahore", "Islamabad"].includes(searchArgs.city)) ||
          (searchArgs.maxPricePerDay !== undefined && (!Number.isFinite(searchArgs.maxPricePerDay) || searchArgs.maxPricePerDay < 0))
        ) {
          toolResult = { error: "Invalid search filters." };
        } else {
          try {
            const vehicles = await findAvailableVehicles({
              type: searchArgs.vehicleType,
              city: searchArgs.city,
              startDate: searchArgs.startDate,
              endDate: searchArgs.endDate,
              maxPricePerDay: searchArgs.maxPricePerDay,
              nameQuery: typeof searchArgs.nameQuery === "string" ? searchArgs.nameQuery.slice(0, 80) : undefined,
              driveMode: searchArgs.driveMode,
            });
            cards = {
              type: "vehicles",
              items: vehicles,
              startDate: searchArgs.startDate,
              endDate: searchArgs.endDate,
              driveMode: searchArgs.driveMode,
            };
            toolResult = {
              vehicles: vehicles.map(({ id, name, type, city, pricePerDay, days, total }) => ({
                id,
                name,
                type,
                city,
                pricePerDay,
                days,
                total,
              })),
              count: vehicles.length,
            };
          } catch (error) {
            if (error instanceof Error && error.message === "INVALID_DATES") {
              toolResult = { error: "The requested dates are invalid. Ask the user to confirm the dates." };
            } else {
              throw error;
            }
          }
        }
      } else if (functionCall.name === "prepare_booking") {
        const vehicleId = typeof args.vehicleId === "string" ? args.vehicleId : "";
        const startDate = typeof args.startDate === "string" ? args.startDate : "";
        const endDate = typeof args.endDate === "string" ? args.endDate : "";
        try {
          const prepared = await prepareBooking(vehicleId, startDate, endDate, args.driveMode === "with_driver" ? "with_driver" : "self_drive");
          const contact = await getRenterContact(sessionUser?.id);
          const token = signToken({
            vehicleId,
            startDate,
            endDate,
            userId: sessionUser?.id || "guest",
            driveMode: prepared.price.driveMode,
            confirmationId: crypto.randomUUID(),
            exp: Date.now() + 15 * 60 * 1000,
          });
          cards = {
            type: "summary",
            vehicle: prepared.vehicle,
            startDate: prepared.startDate,
            endDate: prepared.endDate,
            days: prepared.days,
            total: prepared.total,
            price: prepared.price,
            city: prepared.vehicle.city,
            contact,
            confirmToken: token,
            needsSignIn: !sessionUser?.id,
          };
          toolResult = {
            prepared: true,
            vehicle: prepared.vehicle,
            startDate: prepared.startDate,
            endDate: prepared.endDate,
            days: prepared.days,
            total: prepared.total,
            totalToPay: prepared.price.totalToPay,
            note: "A summary is ready. The user must explicitly confirm in the UI to create a booking.",
          };
        } catch (error) {
          const reason = error instanceof Error ? error.message : "";
          toolResult = { error: reason === "DATE_CONFLICT" ? "Those dates are no longer available." : "Could not prepare that booking; search again or ask the user to verify the vehicle and dates." };
        }
      } else {
        toolResult = { error: "Unknown tool." };
      }

      const modelContent = candidate?.content;
      if (!modelContent) break;
      const functionResponseContent = {
        role: "user",
        parts: [{
          functionResponse: {
            name: functionCall.name,
            response: toolResult,
          },
        }],
      };
      response = await callGemini([...contents, modelContent, functionResponseContent]);
      candidate = response.candidates?.[0];
      functionCall = candidate?.content?.parts?.find((part) => part.functionCall)?.functionCall;
    }

    const text = extractModelText(response) || (
      cards?.type === "vehicles"
        ? `I found ${Array.isArray(cards.items) ? cards.items.length : 0} matching vehicles.`
        : cards?.type === "summary"
          ? "I prepared a booking summary. Review it and confirm only if you want to book."
          : "Tell me the vehicle type, city, and pickup and return dates, and I’ll look for available options."
    );
    return NextResponse.json({ text, cards });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError" || error.message === "AI_UPSTREAM_ERROR")) {
      return apiError("AI_UNAVAILABLE", "AI booking is not available right now. Please browse vehicles instead.", 503);
    }
    const known = error instanceof Error ? BOOKING_ERRORS[error.message] : undefined;
    if (known) return apiError((error as Error).message, known.message, known.status);
    return handleApiError(error, "POST /api/ai/booking-agent");
  }
}
