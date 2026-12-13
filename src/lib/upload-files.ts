import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

type Kind = { ext: string; mime: string };

export function sniffUpload(buf: Buffer): Kind | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: ".jpg", mime: "image/jpeg" };
  }
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length >= png.length && buf.subarray(0, png.length).equals(png)) {
    return { ext: ".png", mime: "image/png" };
  }
  const gif = buf.length >= 6 ? buf.subarray(0, 6).toString("ascii") : "";
  if (gif === "GIF87a" || gif === "GIF89a") {
    return { ext: ".gif", mime: "image/gif" };
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: ".webp", mime: "image/webp" };
  }
  if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { ext: ".pdf", mime: "application/pdf" };
  }
  return null;
}

export function uploadName(ext: string): string {
  return `${Date.now()}-${randomBytes(6).toString("hex")}${ext}`;
}

export async function saveUpload(name: string, buf: Buffer): Promise<void> {
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), buf);
}

const NAME_RE = /^[0-9]+-[a-f0-9]{12}\.(jpg|png|gif|webp|pdf)$/;

export async function readUpload(
  name: string,
): Promise<{ buf: Buffer; mime: string } | null> {
  if (!NAME_RE.test(name)) return null;
  const filePath = path.resolve(UPLOAD_DIR, name);
  if (!filePath.startsWith(`${UPLOAD_DIR}${path.sep}`)) return null;
  const ext = path.extname(name);
  const mime =
    ext === ".jpg"
      ? "image/jpeg"
      : ext === ".png"
        ? "image/png"
        : ext === ".gif"
          ? "image/gif"
          : ext === ".webp"
            ? "image/webp"
            : "application/pdf";
  try {
    const buf = await readFile(filePath);
    return { buf, mime };
  } catch {
    return null;
  }
}
