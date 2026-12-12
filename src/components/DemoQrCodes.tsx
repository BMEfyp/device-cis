"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";

export type DemoLabel = {
  id: number;
  device_id: string;
  name: string;
  qr_payload: string;
};

type Props = {
  devices: DemoLabel[];
  large?: boolean;
};

export function DemoQrCodes({ devices, large = false }: Props) {
  const router = useRouter();
  const [images, setImages] = useState<Record<string, string>>({});
  const size = large ? 360 : 280;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next: Record<string, string> = {};
      for (const device of devices) {
        next[device.qr_payload] = await QRCode.toDataURL(device.qr_payload, {
          errorCorrectionLevel: "M",
          margin: 2,
          width: size,
          color: { dark: "#152028", light: "#ffffff" },
        });
      }
      if (!cancelled) setImages(next);
    })().catch(() => {
      if (!cancelled) setImages({});
    });
    return () => {
      cancelled = true;
    };
  }, [devices, size]);

  if (devices.length === 0) return null;

  return (
    <div className={`demo-qr${large ? " demo-qr-large" : ""}`}>
      <div className="section-head">
        <div>
          <h2>Demonstration QR labels</h2>
          <p className="muted">
            Show these on a second screen while your phone runs{" "}
            <Link href="/scan/camera">/scan/camera</Link>. Same-screen scan is
            unreliable.
          </p>
        </div>
      </div>
      <div className="demo-qr-grid">
        {devices.map((device) => (
          <figure key={device.qr_payload} className="demo-qr-card">
            {images[device.qr_payload] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={images[device.qr_payload]}
                alt={`QR code for ${device.qr_payload}`}
                width={size}
                height={size}
              />
            ) : (
              <div className="demo-qr-placeholder muted">Generating…</div>
            )}
            <figcaption>
              <strong>{device.name}</strong>
              <span className="mono">{device.qr_payload}</span>
              <span className="muted">Device ID: {device.device_id}</span>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => router.push(`/devices/${device.id}`)}
              >
                Open without camera
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
