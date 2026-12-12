import Link from "next/link";
import { redirect } from "next/navigation";
import { lookupDeviceByScanCode } from "@/lib/devices";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ code: string }> };

export default async function DeviceByCodePage({ params }: Props) {
  const { code: raw } = await params;
  const code = decodeURIComponent(raw).trim();

  if (!code) {
    redirect("/scan");
  }

  const device = await lookupDeviceByScanCode(code);
  if (device) {
    redirect(`/devices/${device.id}`);
  }

  return (
    <section className="panel">
      <div className="section-head">
        <div>
          <h1>Unknown scan code</h1>
          <p className="muted">
            The payload did not match any registered device.
          </p>
        </div>
        <Link className="btn btn-ghost" href="/">
          Device list
        </Link>
      </div>
      <div className="error-banner" role="alert">
        <p>
          No device found for <span className="mono">{code}</span>.
        </p>
        <p style={{ marginTop: "0.5rem" }}>
          <Link href={`/scan?code=${encodeURIComponent(code)}`}>
            Retry lookup
          </Link>
          {" · "}
          <Link href="/devices/new">Register a device</Link>
        </p>
      </div>
    </section>
  );
}
