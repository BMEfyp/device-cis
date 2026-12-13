import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { requireSession } from "@/lib/auth";
import { DEVICE_STATUSES, type DeviceStatus } from "@/lib/device-types";
import { getDeviceById } from "@/lib/devices";
import { updateDeviceStatusWithAudit } from "@/lib/ops";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const session = await requireSession();
  const id = Number((await params).id);
  const device = await getDeviceById(id);
  if (!device) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  try {
    const body = (await request.json()) as { status?: string };
    const status = body.status as DeviceStatus;
    if (!DEVICE_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    await updateDeviceStatusWithAudit({
      deviceId: id,
      status,
      actor: session.username,
      role: session.role,
    });
    const updated = await getDeviceById(id);
    return NextResponse.json({ device: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    return NextResponse.json({ error: message }, { status: 403 });
  }
}
