import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";

export async function POST(request: NextRequest) {
  const signingKey = process.env.CALENDLY_WEBHOOK_SIGNING_KEY;

  if (!signingKey) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  const body = await request.text();

  // Verify Calendly signature
  const signature = request.headers.get("calendly-webhook-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 401 });
  }

  // Calendly sends: t=timestamp,v1=hmac_sha256
  const parts = signature.split(",");
  const tPart = parts.find((p) => p.startsWith("t="));
  const v1Part = parts.find((p) => p.startsWith("v1="));

  if (!tPart || !v1Part) {
    return NextResponse.json({ error: "Invalid signature format" }, { status: 401 });
  }

  const timestamp = tPart.slice(2);
  const expectedSig = v1Part.slice(3);

  // Reject replayed webhooks — Calendly's t is a Unix timestamp in ms
  const toleranceMs = 5 * 60 * 1000;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > toleranceMs) {
    return NextResponse.json({ error: "Signature timestamp outside tolerance" }, { status: 401 });
  }

  const toSign = `${timestamp}.${body}`;
  const computed = createHmac("sha256", signingKey).update(toSign).digest("hex");

  const sigBuffer = Buffer.from(expectedSig, "hex");
  const computedBuffer = Buffer.from(computed, "hex");

  if (sigBuffer.length !== computedBuffer.length || !timingSafeEqual(sigBuffer, computedBuffer)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  // Forward verified payload to n8n
  const n8nUrl = process.env.N8N_BASE_URL;
  if (n8nUrl) {
    try {
      await fetch(`${n8nUrl}/webhook/calendly-booking`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.N8N_API_KEY ? { Authorization: `Bearer ${process.env.N8N_API_KEY}` } : {}),
        },
        body,
      });
    } catch (err) {
      console.error("n8n calendly webhook error:", err);
    }
  }

  return NextResponse.json({ received: true });
}
