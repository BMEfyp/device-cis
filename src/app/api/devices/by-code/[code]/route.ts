import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { lookupDeviceByScanCode } from "@/lib/devices";
import { normalizeScanCode } from "@/lib/scan-code";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ code: string }> };

/** Lookup endpoint for HoloLens / scanners: resolve qr_payload or device_id → device. */
export async function GET(_request: Request, { params }: Params) {
  const denied = await requireApiSession();
  if (denied) return denied;
  const { code: raw } = await params;
  const code = normalizeScanCode(decodeURIComponent(raw));
  if (!code) {
    return NextResponse.json(
      { error: "Missing scan code", code: null, device: null },
      { status: 400 },
    );
  }
  try {
    const device = await lookupDeviceByScanCode(code);
    if (!device) {
      return NextResponse.json(
        {
          error: "Unknown scan code",
          code,
          device: null,
        },
        { status: 404 },
      );
    }
    return NextResponse.json({ device, code });
  } catch (error) {
    console.error("lookup by code failed", error);
    return NextResponse.json(
      { error: "Lookup failed", code, device: null },
      { status: 500 },
    );
  }
}
