import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { requireSession } from "@/lib/auth";
import { getDeviceById } from "@/lib/devices";
import { createPass, listPassesForDevice } from "@/lib/ops";
import { canManagePasses } from "@/lib/roles";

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
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const passes = await listPassesForDevice(id);
  return NextResponse.json({ passes });
}

export async function POST(request: Request, { params }: Params) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const session = await requireSession();
  if (!canManagePasses(session.role)) {
    return NextResponse.json(
      { error: "Only senior or admin can add passes" },
      { status: 403 },
    );
  }
  const id = Number((await params).id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  try {
    const body = (await request.json()) as {
      pass_type?: string;
      status?: string;
      issued_at?: string;
      expires_at?: string;
      certificate_path?: string;
      notes?: string;
    };
    const pass = await createPass({
      device_id: id,
      pass_type: body.pass_type as "calibration" | "inspection",
      status: (body.status as "valid" | "expired" | "pending") || "pending",
      issued_at: body.issued_at,
      expires_at: body.expires_at,
      certificate_path: body.certificate_path,
      notes: body.notes,
      actor: session.username,
    });
    return NextResponse.json({ pass }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
