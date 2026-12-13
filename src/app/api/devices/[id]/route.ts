import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { getDeviceById, updateDevice, type DeviceInput } from "@/lib/devices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  try {
    const device = await getDeviceById(id);
    if (!device) {
      return NextResponse.json({ error: "Device not found" }, { status: 404 });
    }
    return NextResponse.json({ device });
  } catch (error) {
    console.error("get device failed", error);
    return NextResponse.json(
      { error: "Failed to load device" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, { params }: Params) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  try {
    const existing = await getDeviceById(id);
    if (!existing) {
      return NextResponse.json({ error: "Device not found" }, { status: 404 });
    }
    const body = (await request.json()) as Partial<DeviceInput>;
    // Status changes (incl. return-to-service) go through POST .../status only.
    const device = await updateDevice(id, {
      device_id: String(body.device_id ?? ""),
      name: String(body.name ?? ""),
      model: String(body.model ?? ""),
      manufacturer: body.manufacturer ?? null,
      manufacturer_info: body.manufacturer_info ?? null,
      serial_number: body.serial_number ?? null,
      supplier: body.supplier ?? null,
      location: String(body.location ?? ""),
      status: existing.status,
      qr_payload: String(body.qr_payload ?? ""),
      notes: String(body.notes ?? ""),
    });
    if (!device) {
      return NextResponse.json({ error: "Device not found" }, { status: 404 });
    }
    return NextResponse.json({ device });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update device";
    const conflict =
      /unique|duplicate/i.test(message) ||
      (typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: string }).code === "23505");
    return NextResponse.json(
      { error: conflict ? "device_id or qr_payload already exists" : message },
      { status: conflict ? 409 : 400 },
    );
  }
}
