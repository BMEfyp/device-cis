import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { listSpareParts } from "@/lib/ops";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const model = new URL(request.url).searchParams.get("model") ?? undefined;
  const parts = await listSpareParts(model || undefined);
  return NextResponse.json({ parts });
}
