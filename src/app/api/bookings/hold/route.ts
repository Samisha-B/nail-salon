import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readEnv } from "@/lib/env";
import { BookingError } from "@/lib/booking/load";
import { SlotTakenError, createHold, holdInput } from "@/lib/booking/hold";

export const dynamic = "force-dynamic";

const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status });

// With no secret configured, local development passes; production fails closed.
async function verifyTurnstile(token: string | undefined, ip: string | null): Promise<boolean> {
  const secret = readEnv("TURNSTILE_SECRET_KEY");
  if (!secret) return process.env.NODE_ENV !== "production";
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  if (readEnv("ONLINE_BOOKING_ENABLED") !== "true") return fail("Online booking is not open yet. Please message us on WhatsApp.", 503);

  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return fail("Forbidden", 403);
    } catch {
      return fail("Forbidden", 403);
    }
  }
  const length = Number(req.headers.get("content-length") ?? "0");
  if (length > 5000) return fail("Request too large", 413);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request", 400);
  }

  const rawToken = (body as { turnstileToken?: unknown } | null)?.turnstileToken;
  const token = typeof rawToken === "string" ? rawToken.slice(0, 2048) : undefined;
  if (!(await verifyTurnstile(token, req.headers.get("cf-connecting-ip")))) {
    return fail("Please complete the security check and try again.", 403);
  }

  const parsed = holdInput.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check your details", 400);

  const { db, close } = getDb();
  try {
    const hold = await createHold(db, parsed.data);
    return NextResponse.json(hold, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof SlotTakenError) return fail(e.message, 409);
    if (e instanceof BookingError) return fail(e.message, 400);
    console.error("hold failed", e);
    return fail("Could not hold this time. Please try again.", 500);
  } finally {
    await close();
  }
}
