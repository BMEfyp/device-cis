import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { requireSession } from "@/lib/auth";
import { createWorkOrder, listWorkOrders } from "@/lib/ops";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const url = new URL(request.url);
  const deviceId = url.searchParams.get("deviceId");
  const orders = await listWorkOrders(
    deviceId ? Number(deviceId) : undefined,
  );
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const session = await requireSession();
  try {
    const body = (await request.json()) as {
      device_id?: number;
      symptom?: string;
      priority?: string;
      assignee?: string;
    };
    if (!body.device_id || !body.symptom?.trim()) {
      return NextResponse.json(
        { error: "device_id and symptom required" },
        { status: 400 },
      );
    }
    const priority = (body.priority ?? "medium") as
      | "low"
      | "medium"
      | "high"
      | "critical";
    const order = await createWorkOrder({
      device_id: Number(body.device_id),
      symptom: body.symptom,
      priority,
      assignee: body.assignee,
      created_by: session.username,
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
