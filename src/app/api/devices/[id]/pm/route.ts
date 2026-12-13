import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { requireSession } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import {
  PM_RESULTS,
  type PmResult,
} from "@/lib/device-types";
import { getDeviceById } from "@/lib/devices";
import { bumpPmScheduleAfterInspection } from "@/lib/ops";
import { canClosePm } from "@/lib/roles";
import {
  createPmInspection,
  listPmInspectionsForDevice,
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
  const inspections = await listPmInspectionsForDevice(id);
  return NextResponse.json({ inspections });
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
      title?: string;
      inspector?: string;
      notes?: string;
      items?: { item_label?: string; result?: string; item_notes?: string }[];
    };
    const items = (body.items ?? []).map((item) => ({
      item_label: String(item.item_label ?? ""),
      result: item.result as PmResult,
      item_notes: String(item.item_notes ?? ""),
    }));
    for (const item of items) {
      if (!PM_RESULTS.includes(item.result)) {
        return NextResponse.json(
          { error: "Each result must be pass, fail, or na" },
          { status: 400 },
        );
      }
    }
    const session = await requireSession();
    const finalize = Boolean(
      (body as { finalize?: boolean }).finalize && canClosePm(session.role),
    );
    const inspection = await createPmInspection({
      device_id: id,
      title: body.title,
      inspector: body.inspector || session.display_name,
      notes: body.notes,
      items,
    });
    await writeAudit({
      actor: session.username,
      action: "pm_submitted",
      entity_type: "pm_inspection",
      entity_id: inspection.id,
      detail: `Device ${device.device_id}: ${inspection.title}`,
    });
    if (finalize || canClosePm(session.role)) {
      await bumpPmScheduleAfterInspection(id, session.username);
    }
    return NextResponse.json({ inspection }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save PM form";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
