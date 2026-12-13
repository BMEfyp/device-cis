"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Role } from "@/lib/roles";
import { canCloseWorkOrder } from "@/lib/roles";

type Props = {
  id: number;
  status: string;
  role: Role;
};

export function WorkOrderStatusControls({ id, status, role }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function setStatus(next: string) {
    setPending(true);
    await fetch(`/api/work-orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setPending(false);
    router.refresh();
  }

  return (
    <div className="inline-actions">
      {status !== "in-progress" && status !== "closed" ? (
        <button
          type="button"
          className="btn btn-ghost"
          disabled={pending}
          onClick={() => void setStatus("in-progress")}
        >
          Start
        </button>
      ) : null}
      {status !== "resolved" && status !== "closed" ? (
        <button
          type="button"
          className="btn btn-ghost"
          disabled={pending}
          onClick={() => void setStatus("resolved")}
        >
          Resolve
        </button>
      ) : null}
      {status !== "closed" && canCloseWorkOrder(role) ? (
        <button
          type="button"
          className="btn btn-primary"
          disabled={pending}
          onClick={() => void setStatus("closed")}
        >
          Close
        </button>
      ) : null}
    </div>
  );
}
