"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";

type Props = {
  onScanned?: (code: string) => void;
};

export function CameraScanner({ onScanned }: Props) {
  const router = useRouter();
  const regionId = useId().replace(/:/g, "");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const handlingRef = useRef(false);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastCode, setLastCode] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current;
      scannerRef.current = null;
      if (scanner) {
        scanner
          .stop()
          .catch(() => undefined)
          .finally(() => {
            try {
              scanner.clear();
            } catch {
              /* ignore */
            }
          });
      }
    };
  }, []);

  async function start() {
    setError(null);
    handlingRef.current = false;
    try {
      const scanner = new Html5Qrcode(regionId, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
        ],
        verbose: false,
      });
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 8,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1,
        },
        (decoded) => {
          const code = decoded.trim();
          if (!code || handlingRef.current) return;
          handlingRef.current = true;
          setLastCode(code);
          onScanned?.(code);
          const scanner = scannerRef.current;
          if (scanner) {
            scanner
              .stop()
              .catch(() => undefined)
              .finally(() => {
                setActive(false);
                router.push(`/scan?code=${encodeURIComponent(code)}`);
              });
          } else {
            router.push(`/scan?code=${encodeURIComponent(code)}`);
          }
        },
        () => {
          /* ignore frame decode misses */
        },
      );
      setActive(true);
    } catch (err) {
      scannerRef.current = null;
      setActive(false);
      const message =
        err instanceof Error ? err.message : "Could not open the camera";
      setError(
        /NotAllowedError|Permission/i.test(message)
          ? "Camera permission denied. Allow camera access, or type the code below."
          : "Camera unavailable on this device. Type or paste the code below instead.",
      );
    }
  }

  async function stop() {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setActive(false);
    if (!scanner) return;
    try {
      await scanner.stop();
      scanner.clear();
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="camera-scanner">
      <div className="section-head" style={{ marginBottom: "0.75rem" }}>
        <div>
          <h2>Camera scan</h2>
          <p className="muted">
            Point at a device QR or barcode. Works best with rear camera on a
            phone or tablet.
          </p>
        </div>
        {!active ? (
          <button type="button" className="btn btn-primary" onClick={start}>
            Start camera
          </button>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={stop}>
            Stop camera
          </button>
        )}
      </div>

      <div
        id={regionId}
        className={`camera-viewport${active ? " is-active" : ""}`}
      />

      {!active && !error ? (
        <p className="muted camera-hint">
          Camera stays off until you start it. HTTPS or localhost is required
          for browser camera access.
        </p>
      ) : null}

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      {lastCode ? (
        <p className="muted" style={{ marginTop: "0.65rem" }}>
          Last scan: <span className="mono">{lastCode}</span>
        </p>
      ) : null}
    </div>
  );
}
