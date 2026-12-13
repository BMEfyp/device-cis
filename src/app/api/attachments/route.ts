import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { requireSession } from "@/lib/auth";
import { addAttachment } from "@/lib/ops";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const session = await requireSession();

  try {
    const form = await request.formData();
    const entityType = String(form.get("entity_type") ?? "");
    const entityId = Number(form.get("entity_id"));
    const caption = String(form.get("caption") ?? "");
    const file = form.get("file");

    if (
      entityType !== "work_order" &&
      entityType !== "maintenance" &&
      entityType !== "visit"
    ) {
      return NextResponse.json({ error: "Invalid entity_type" }, { status: 400 });
    }
    if (!Number.isFinite(entityId) || !(file instanceof File)) {
      return NextResponse.json(
        { error: "entity_id and file required" },
        { status: 400 },
      );
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Max file size 5MB" }, { status: 400 });
    }

    const ext = path.extname(file.name || "").toLowerCase().slice(0, 12);
    const allowed = new Set([
      ".pdf",
      ".png",
      ".jpg",
      ".jpeg",
      ".gif",
      ".webp",
      ".txt",
    ]);
    if (!allowed.has(ext)) {
      return NextResponse.json(
        { error: "Only PDF, images, or plain text uploads are allowed" },
        { status: 400 },
      );
    }
    const name = `${Date.now()}-${randomBytes(6).toString("hex")}${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    const buf = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, name), buf);
    const filePath = `/uploads/${name}`;

    const attachment = await addAttachment({
      entity_type: entityType,
      entity_id: entityId,
      file_path: filePath,
      caption: caption || file.name,
      uploaded_by: session.username,
    });
    return NextResponse.json({ attachment }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
