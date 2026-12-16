import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { assignToAgent } from "@/lib/routing";
import { assertCustomerWindow, saveMessage } from "@/lib/bot";
import { sendWhatsAppText } from "@/lib/whatsapp";
import { CUSTOMER_WINDOW_ERROR, takeoverNotice } from "@/lib/wa-controls";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireApiUser();
  if (error) return error;
  const { id } = await params;
  const body = (await request.json()) as { agentUserId?: string };
  if (!body.agentUserId) {
    return NextResponse.json({ error: "Elegí un asesor" }, { status: 400 });
  }

  const assigned = await assignToAgent(id, body.agentUserId, "derivacion_manual", user.id);
  if (!assigned) return NextResponse.json({ error: "Asesor no encontrado" }, { status: 404 });

  const notice = takeoverNotice(assigned.user.fullName, assigned.agent?.department);
  await saveMessage({
    conversationId: id,
    senderType: "BOT",
    content: notice,
    metadata: { kind: "assign" },
  });
  let warning: string | undefined;
  if (assigned.conversation.channel !== "simulator") {
    try {
      await assertCustomerWindow(assigned.conversation);
      await sendWhatsAppText(assigned.conversation.whatsappPhone, notice);
    } catch (err) {
      warning = err instanceof Error ? err.message : CUSTOMER_WINDOW_ERROR;
    }
  }
  return NextResponse.json({ conversation: assigned.conversation, warning });
}
