import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { requireSession } from "@/lib/auth";
import { linkPartToWorkOrder } from "@/lib/ops";
import { canEditParts } from "@/lib/roles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const session = await requireSession();
  if (!canEditParts(session.role)) {
    return NextResponse.json(
      { error: "Only an admin can update parts inventory" },
      { status: 403 },
    );
  }
  const id = Number((await params).id);
  try {
    const body = (await request.json()) as {
      spare_part_id?: number;
      qty_used?: number;
    };
    if (!body.spare_part_id) {
      return NextResponse.json({ error: "spare_part_id required" }, { status: 400 });
    }
    await linkPartToWorkOrder({
      work_order_id: id,
      spare_part_id: Number(body.spare_part_id),
      qty_used: Number(body.qty_used ?? 1),
      actor: session.username,
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
