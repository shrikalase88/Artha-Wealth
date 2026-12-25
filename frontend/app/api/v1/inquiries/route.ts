import { NextRequest, NextResponse } from "next/server";

const ALLOWED_KINDS = new Set([
  "contact",
  "portfolio_review",
  "b2b_widget",
  "daily_brief",
]);

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  // Honeypot anti-spam field (hidden from users & assistive tech)
  if (typeof body.website_url === "string" && body.website_url.trim().length > 0) {
    return NextResponse.json({ ok: true, id: "ref_accepted" }, { status: 201 });
  }

  const kind = typeof body.kind === "string" && ALLOWED_KINDS.has(body.kind) ? body.kind : "contact";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const domain = typeof body.domain === "string" ? body.domain.trim() : "";
  const widgetBundle = typeof body.widgetBundle === "string" ? body.widgetBundle.trim() : "";
  const consent = body.consent === true;

  if (kind !== "daily_brief" && name.length < 2) {
    return NextResponse.json({ error: "Please enter your name (at least 2 characters)." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
  }
  if (kind === "portfolio_review" && !consent) {
    return NextResponse.json(
      { error: "Consent is required before requesting a SEBI-registered advisor introduction." },
      { status: 400 }
    );
  }
  if (kind === "b2b_widget" && domain.length < 3) {
    return NextResponse.json(
      { error: "Please enter your website, blog, or newsletter domain for white-label setup." },
      { status: 400 }
    );
  }
  if (kind === "contact" && message.length < 5) {
    return NextResponse.json({ error: "Please enter a brief message." }, { status: 400 });
  }

  const receiptId = `artha_${Date.now().toString(36)}`;
  const record = {
    receiptId,
    kind,
    name: name.slice(0, 120),
    email: email.slice(0, 160),
    phone: phone.slice(0, 30),
    domain: domain ? domain.slice(0, 180) : undefined,
    widgetBundle: widgetBundle ? widgetBundle.slice(0, 80) : undefined,
    message: message.slice(0, 1500),
    consent,
    portfolioMeta:
      typeof body.portfolioSummary === "string" ? body.portfolioSummary.slice(0, 400) : undefined,
    receivedAt: new Date().toISOString(),
  };

  let forwarded = false;
  const webhookUrl = (process.env.INQUIRY_WEBHOOK_URL || "").trim();
  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
        signal: AbortSignal.timeout(4000),
      });
      forwarded = res.ok;
    } catch {
      forwarded = false;
    }
  }

  return NextResponse.json(
    {
      ok: true,
      id: receiptId,
      kind,
      forwarded,
      receivedAt: record.receivedAt,
    },
    { status: 201 }
  );
}
