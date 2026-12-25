import { connectDataBase } from "@/lib/db";
import RateLimit from "@/models/ratelimit";

const memory = new Map<string, { count: number; resetAt: number }>();

function consumeInMemory(key: string, limit: number, resetAt: number) {
  const now = Date.now();
  if (memory.size > 10_000) {
    for (const [k, v] of memory) if (v.resetAt <= now) memory.delete(k);
  }
  const entry = memory.get(key) || { count: 0, resetAt };
  entry.count += 1;
  memory.set(key, entry);
  return entry.count <= limit;
}

/**
 * Counts one use of `key` and returns false once `limit` is passed in the window.
 * Stored in MongoDB so the limit holds across server instances; falls back to
 * memory if the database is unreachable.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const window = Math.floor(Date.now() / windowMs);
  const id = `${key}:${window}`;
  const resetAt = (window + 1) * windowMs;
  const consume = () =>
    RateLimit.findOneAndUpdate(
      { _id: id },
      { $inc: { count: 1 }, $setOnInsert: { resetAt: new Date(resetAt) } },
      { upsert: true, new: true }
    ).lean<{ count: number } | null>();
  try {
    await connectDataBase();
    // Two simultaneous first requests can both try to insert; the loser retries as an update.
    const entry = await consume().catch(consume);
    return (entry?.count ?? 1) <= limit;
  } catch {
    return consumeInMemory(id, limit, resetAt);
  }
}

export function getClientIp(headers: Headers | Record<string, unknown> | undefined): string {
  const read = (name: string) =>
    headers instanceof Headers ? headers.get(name) : (headers?.[name] as string | undefined);
  return String(read("x-forwarded-for") || "").split(",")[0].trim() || read("x-real-ip") || "local";
}
