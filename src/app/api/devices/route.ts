import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import {
  createDevice,
  DEVICE_STATUSES,
  listDevices,
  type DeviceInput,
  type DeviceStatus,
} from "@/lib/devices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireApiSession();
  if (denied) return denied;
  try {
    const devices = await listDevices();
    return NextResponse.json({ devices });
  } catch (error) {
    console.error("list devices failed", error);
    return NextResponse.json(
      { error: "Failed to list devices" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const denied = await requireApiSession();
  if (denied) return denied;
  try {
    const body = (await request.json()) as Partial<DeviceInput>;
    const status = body.status as DeviceStatus;
    if (!DEVICE_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    const device = await createDevice({
      device_id: String(body.device_id ?? ""),
      name: String(body.name ?? ""),
      model: String(body.model ?? ""),
      manufacturer: body.manufacturer ?? null,
      manufacturer_info: body.manufacturer_info ?? null,
      serial_number: body.serial_number ?? null,
      supplier: body.supplier ?? null,
      location: String(body.location ?? ""),
      status,
      qr_payload: String(body.qr_payload ?? ""),
      notes: String(body.notes ?? ""),
    });
    return NextResponse.json({ device }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create device";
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
