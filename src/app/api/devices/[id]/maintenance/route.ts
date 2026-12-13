import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { WORK_TYPES, type WorkType } from "@/lib/device-types";
import { getDeviceById } from "@/lib/devices";
import {
  createMaintenanceRecord,
  listMaintenanceForDevice,
} from "@/lib/support";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const id = Number((await params).id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const device = await getDeviceById(id);
  if (!device) {
    return NextResponse.json({ error: "Device not found" }, { status: 404 });
  }
  const records = await listMaintenanceForDevice(id);
  return NextResponse.json({ records });
}

export async function POST(request: Request, { params }: Params) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const id = Number((await params).id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const device = await getDeviceById(id);
  if (!device) {
    return NextResponse.json({ error: "Device not found" }, { status: 404 });
  }
  try {
    const body = (await request.json()) as {
      work_type?: string;
      work_done?: string;
      performed_by?: string;
      notes?: string;
    };
    const work_type = body.work_type as WorkType;
    if (!WORK_TYPES.includes(work_type)) {
      return NextResponse.json(
        { error: "work_type must be PM or CM" },
        { status: 400 },
      );
    }
    const record = await createMaintenanceRecord({
      device_id: id,
      work_type,
      work_done: String(body.work_done ?? ""),
      performed_by: String(body.performed_by ?? ""),
      notes: String(body.notes ?? ""),
    });
    return NextResponse.json({ record }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save record";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
