import { NextRequest, NextResponse } from "next/server";
import { handleInboundWhatsApp } from "@/lib/bot";
import { markWhatsAppRead, parseWhatsAppPayload, verifyWebhookSignature } from "@/lib/whatsapp";

export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("hub.mode");
  const token = request.nextUrl.searchParams.get("hub.verify_token");
  const challenge = request.nextUrl.searchParams.get("hub.challenge");
  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge ?? "", { status: 200 });
  }
  return NextResponse.json({ error: "Token inválido" }, { status: 403 });
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  const secret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (secret && !verifyWebhookSignature(raw, request.headers.get("x-hub-signature-256"), secret)) {
    return NextResponse.json({ error: "Firma inválida" }, { status: 403 });
  }

  let body: unknown = null;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch {
    body = null;
  }
  if (!body) return NextResponse.json({ ok: true });

  const inbound = await parseWhatsAppPayload(body);
  for (const message of inbound) {
    if (message.whatsappId) {
      void markWhatsAppRead(message.whatsappId);
    }
    await handleInboundWhatsApp({
      phone: message.from,
      name: message.name,
      text: message.text,
      whatsappId: message.whatsappId,
      channel: "whatsapp",
      media: message.media,
      pendingMedia: message.pendingMedia,
    });
  }

  return NextResponse.json({ ok: true, processed: inbound.length });
}
