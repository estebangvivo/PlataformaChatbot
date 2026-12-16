import { prisma } from "./db";
import { mediaLabel, mediaKind } from "./media";
import { savePublicUpload } from "./uploads";
import { parseJson } from "./utils";
import { downloadWhatsAppMedia } from "./whatsapp";

type PendingMeta = {
  kind?: string;
  pending?: boolean;
  mediaId?: string;
  mime?: string;
  filename?: string;
  url?: string;
};

export async function recoverPendingMedia(conversationId: string) {
  const rows = await prisma.message.findMany({
    where: { conversationId, senderType: "USER" },
    orderBy: { timestamp: "desc" },
    take: 40,
  });

  for (const row of rows) {
    const meta = parseJson<PendingMeta>(row.metadata, {});
    if (!meta.pending || !meta.mediaId || meta.url) continue;
    const media = await downloadWhatsAppMedia(meta.mediaId);
    if (!media) continue;
    if (meta.mime) media.mime = meta.mime;
    if (meta.filename) media.filename = meta.filename;
    const stored = await savePublicUpload(media);
    await prisma.message.update({
      where: { id: row.id },
      data: {
        metadata: JSON.stringify({
          kind: "media",
          pending: false,
          mediaId: meta.mediaId,
          mime: media.mime,
          filename: meta.filename || stored.filename,
          url: stored.url,
        }),
        content: row.content.startsWith("[")
          ? row.content
          : `${mediaLabel(mediaKind(media.mime))}\n${row.content}`.trim(),
      },
    });
  }
}
