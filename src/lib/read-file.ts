const FILE_MAX = 6 * 1024 * 1024;
const VIDEO_MAX = 16 * 1024 * 1024;

export async function readFileAsMedia(file: File) {
  const video = file.type.startsWith("video/");
  const max = video ? VIDEO_MAX : FILE_MAX;
  if (file.size > max) {
    throw new Error(video ? "El video supera 16 MB, el límite de WhatsApp" : "El archivo supera 6 MB");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return {
    mime: file.type || "application/octet-stream",
    filename: file.name,
    dataBase64: btoa(binary),
  };
}
