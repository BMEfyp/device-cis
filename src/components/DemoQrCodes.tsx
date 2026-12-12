"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";

export type DemoLabel = {
  device_id: string;
  name: string;
  qr_payload: string;
};

type Props = {
  devices: DemoLabel[];
};

export function DemoQrCodes({ devices }: Props) {
  const [images, setImages] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next: Record<string, string> = {};
      for (const device of devices) {
        next[device.qr_payload] = await QRCode.toDataURL(device.qr_payload, {
          errorCorrectionLevel: "M",
          margin: 1,
          width: 220,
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
  }, [devices]);

  if (devices.length === 0) return null;

  return (
    <div className="demo-qr">
      <div className="section-head">
        <div>
          <h2>Demonstration QR labels</h2>
          <p className="muted">
            Point the camera at one of these codes (or open on a second screen /
            print). Payload matches the sample registry.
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
                width={220}
                height={220}
              />
            ) : (
              <div className="demo-qr-placeholder muted">Generating…</div>
            )}
            <figcaption>
              <strong>{device.name}</strong>
              <span className="mono">{device.qr_payload}</span>
              <span className="muted">
                Serial / device ID:{" "}
                <Link href={`/scan?code=${encodeURIComponent(device.device_id)}`}>
                  {device.device_id}
                </Link>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
