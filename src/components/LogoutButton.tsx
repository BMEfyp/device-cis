"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    try {
      await fetch("/api/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      className="btn btn-ghost"
      disabled={pending}
      onClick={() => void logout()}
    >
      {pending ? "Signing out…" : "Log out"}
    </button>
  );
}
