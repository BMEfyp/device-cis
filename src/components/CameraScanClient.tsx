"use client";

import dynamic from "next/dynamic";

const CameraScanner = dynamic(
  () =>
    import("@/components/CameraScanner").then((mod) => mod.CameraScanner),
  {
    ssr: false,
    loading: () => <p className="muted">Preparing camera…</p>,
  },
);

export function CameraScanClient() {
  return <CameraScanner />;
}
