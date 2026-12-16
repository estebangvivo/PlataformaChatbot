import { mediaKind, mediaLabel } from "./media";
import { normalizeText } from "./utils";

export const MENU_COOLDOWN_MS = 15 * 60 * 1000;
export const CUSTOMER_WINDOW_MS = 24 * 60 * 60 * 1000;

const PAYMENT_RE =
  /\b(transferenc\w*|comprobante\w*|pago\w*|pague|pagaste|deposito\w*|dep[oó]sito\w*|cbu|cvu|alias|recibo\w*|factura\w*|boleta\w*|arancel\w*)\b/i;

export function menuCooldownActive(lastMenuAt?: string | null, now = Date.now()) {
  if (!lastMenuAt) return false;
  const at = Date.parse(lastMenuAt);
  if (!Number.isFinite(at)) return false;
  return now - at < MENU_COOLDOWN_MS;
}

/** Un párrafo real no es una elección de menú. No hay que reenviar la lista. */
export function looksLikeOffMenuConversation(text: string) {
  const t = text.trim();
  if (!t) return false;
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length <= 3 && t.length <= 48) return false;
  if (words.length >= 5) return true;
  return t.length > 80;
}

export function handoffAskMessage(area?: string | null) {
  const who = area?.trim() ? `el área de ${area.trim()}` : "mesa";
  return `Bien. Vamos a comunicarte con ${who}.\nContanos brevemente tu consulta, así quien te atienda ya la tiene.`;
}

export function takeoverNotice(fullName: string, department?: string | null) {
  const first = fullName.trim().split(/\s+/).filter(Boolean)[0] || "un agente";
  return department?.trim()
    ? `Te atiende ${first} de ${department.trim()}.`
    : `Te atiende ${first} de Regional 5.`;
}

export const CUSTOMER_WINDOW_ERROR =
  "Pasaron más de 24 horas desde el último mensaje del matriculado. WhatsApp no deja escribir hasta que vuelva a escribir, o hay que usar una plantilla.";

export function isCustomerWindowOpen(lastUserMessageAt: Date | null, now = Date.now()) {
  if (!lastUserMessageAt) return false;
  return now - lastUserMessageAt.getTime() < CUSTOMER_WINDOW_MS;
}

export function classifyBareMedia(input: {
  mime: string;
  caption?: string | null;
  filename?: string | null;
}) {
  const caption = input.caption?.trim() || "";
  const mime = input.mime?.trim() || "";
  const kind = mediaKind(mime);
  const knownMime = Boolean(mime) && mime !== "application/octet-stream";
  const blob = normalizeText(`${caption} ${input.filename ?? ""}`);
  const payment = PAYMENT_RE.test(blob);
  const bareFile = knownMime && !caption && (kind === "image" || kind === "pdf" || kind === "file");
  const bareAv = knownMime && !caption && (kind === "audio" || kind === "video");

  if (payment || bareFile) {
    return {
      handoff: true,
      department: "Tesorería",
      note: caption
        ? `[Archivo] ${caption}`
        : `[${mediaLabel(kind)}] Posible comprobante. Lo derivé a Tesorería.`,
    };
  }
  if (bareAv) {
    return {
      handoff: true,
      department: "Consultas Generales y Ejercicio Profesional",
      note: `[${mediaLabel(kind)}] Envió un archivo sin texto.`,
    };
  }
  return { handoff: false, department: undefined as string | undefined, note: caption };
}
