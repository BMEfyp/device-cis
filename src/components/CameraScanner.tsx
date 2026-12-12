"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Html5Qrcode,
  Html5QrcodeSupportedFormats,
  type CameraDevice,
} from "html5-qrcode";
import { normalizeScanCode } from "@/lib/scan-code";

type Props = {
  autoStart?: boolean;
  compact?: boolean;
};

async function openDeviceForCode(
  code: string,
): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const response = await fetch(
    `/api/devices/by-code/${encodeURIComponent(code)}`,
  );
  const data = (await response.json()) as {
    device?: { id: number };
    error?: string;
  };
  if (response.ok && data.device) {
    return { ok: true, id: data.device.id };
  }
  return {
    ok: false,
    error:
      data.error === "Unknown scan code"
        ? `Scanned “${code}” — not in the registry. Use a demo label (CIS-QR-INF-1001).`
        : data.error ?? "Lookup failed",
  };
}

function pickBackCamera(cameras: CameraDevice[]): string | null {
  if (cameras.length === 0) return null;
  const back = cameras.find((c) =>
    /back|rear|environment|后|後|カメラ/i.test(c.label),
  );
  return (back ?? cameras[cameras.length - 1]).id;
}

export function CameraScanner({ autoStart = false, compact = false }: Props) {
  const router = useRouter();
  const regionId = `qr-reader-${useId().replace(/:/g, "")}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const handlingRef = useRef(false);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [cameraId, setCameraId] = useState<string>("");
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState<string>("Camera is off");
  const [error, setError] = useState<string | null>(null);
  const [lastCode, setLastCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setActive(false);
    if (!scanner) return;
    try {
      if (scanner.isScanning) await scanner.stop();
    } catch {
      /* ignore */
    }
    try {
      scanner.clear();
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    return () => {
      void stopScanner();
    };
  }, [stopScanner]);

  const handleDecoded = useCallback(
    async (raw: string) => {
      const code = normalizeScanCode(raw);
      if (!code || handlingRef.current) return;
      handlingRef.current = true;
      setLastCode(code);
      setStatus(`Code read: ${code} — opening CIS…`);
      setBusy(true);
      setError(null);

      await stopScanner();

      try {
        const result = await openDeviceForCode(code);
        if (result.ok) {
          setStatus("Opening device record…");
          router.push(`/devices/${result.id}`);
          router.refresh();
          return;
        }
        setError(result.error);
        setStatus("Scan again — unknown code");
        handlingRef.current = false;
      } catch {
        setError("Lookup failed after scan. Check network and try again.");
        handlingRef.current = false;
      } finally {
        setBusy(false);
      }
    },
    [router, stopScanner],
  );

  async function ensurePermissionAndCameras(): Promise<CameraDevice[]> {
    // Explicit permission prompt improves success on phones.
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
    stream.getTracks().forEach((t) => t.stop());
    const list = await Html5Qrcode.getCameras();
    setCameras(list);
    return list;
  }

  async function startWithCamera(selectedId?: string) {
    setError(null);
    setBusy(true);
    handlingRef.current = false;
    setStatus("Requesting camera…");

    if (
      typeof window !== "undefined" &&
      !window.isSecureContext &&
      location.hostname !== "localhost" &&
      location.hostname !== "127.0.0.1"
    ) {
      setError(
        "Camera needs HTTPS (or localhost). Open this app from the published link or a secure preview URL on your phone.",
      );
      setBusy(false);
      setStatus("Camera blocked — insecure page");
      return;
    }

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("getUserMedia not supported");
      }

      await stopScanner();
      const list = cameras.length
        ? cameras
        : await ensurePermissionAndCameras();
      if (list.length === 0) {
        throw new Error("No camera devices");
      }

      const id = selectedId || cameraId || pickBackCamera(list) || list[0].id;
      setCameraId(id);

      const scanner = new Html5Qrcode(regionId, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
        ],
        verbose: false,
      });
      scannerRef.current = scanner;

      const boxSize = compact ? 220 : Math.min(300, window.innerWidth - 64);

      await scanner.start(
        id,
        {
          fps: 12,
          qrbox: { width: boxSize, height: boxSize },
          aspectRatio: 1.333,
          disableFlip: false,
        },
        (decoded) => {
          void handleDecoded(decoded);
        },
        () => undefined,
      );

      setActive(true);
      setStatus("Point the camera at a device QR label…");
    } catch (err) {
      await stopScanner();
      const message = err instanceof Error ? err.message : String(err);
      if (/NotAllowedError|Permission|denied/i.test(message)) {
        setError(
          "Camera permission denied. On your phone: allow Camera for this site, then tap Start camera again.",
        );
        setStatus("Permission denied");
      } else if (/NotFoundError|no camera|devices/i.test(message)) {
        setError("No camera found on this device.");
        setStatus("No camera");
      } else if (/secure|https/i.test(message)) {
        setError(
          "This browser blocks camera on non-HTTPS pages. Open the app on your phone via a secure preview/published URL.",
        );
        setStatus("Needs HTTPS");
      } else {
        setError(
          `Camera could not start (${message}). Open /scan/camera in Chrome or Safari on your phone, allow camera, then scan a printed demo QR.`,
        );
        setStatus("Camera failed to start");
      }
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!autoStart) return;
    // Browsers require a user gesture for camera — show CTA; don't silent-fail auto.
  }, [autoStart]);

  return (
    <div className={`camera-scanner${compact ? "" : " camera-scanner-hero"}`}>
      <div className="section-head" style={{ marginBottom: "0.75rem" }}>
        <div>
          <h2>Use camera to open CIS</h2>
          <p className="muted">
            Allow camera access, then point at a printed QR (or a QR on a second
            phone). Scanning a QR on this same screen usually fails.
          </p>
        </div>
        <div className="nav-links">
          {!active ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => void startWithCamera()}
            >
              {busy ? "Starting…" : "Start camera"}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setStatus("Camera stopped");
                void stopScanner();
              }}
            >
              Stop camera
            </button>
          )}
        </div>
      </div>

      {cameras.length > 1 ? (
        <label className="camera-select">
          Camera
          <select
            value={cameraId}
            disabled={busy}
            onChange={(e) => {
              const next = e.target.value;
              setCameraId(next);
              if (active) void startWithCamera(next);
            }}
          >
            {cameras.map((cam) => (
              <option key={cam.id} value={cam.id}>
                {cam.label || cam.id}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div
        id={regionId}
        className={`camera-viewport${active ? " is-active" : ""}`}
        aria-live="polite"
      />

      <p className={`camera-status${active ? " is-live" : ""}`}>{status}</p>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      {lastCode ? (
        <p className="muted" style={{ marginTop: "0.5rem" }}>
          Last code: <span className="mono">{lastCode}</span>
        </p>
      ) : null}

      <ol className="camera-steps muted">
        <li>Open this page in <strong>Chrome/Safari on your phone</strong> (not only the Cursor embed).</li>
        <li>Tap <strong>Start camera</strong> and allow permission.</li>
        <li>
          Point at a demo QR from{" "}
          <a href="/scan/labels">/scan/labels</a> on another screen, or a printout.
        </li>
        <li>CIS opens the matching device page automatically.</li>
      </ol>
    </div>
  );
}
