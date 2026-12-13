import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <div className="login-page">
      <section className="panel login-panel">
        <div className="brand-block" style={{ marginBottom: "1.25rem" }}>
          <p className="brand">
            Clinical Information System <span>CIS</span>
          </p>
          <p className="brand-sub">
            Sign in to access the biomedical equipment registry.
          </p>
        </div>
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <LoginForm />
        </Suspense>
      </section>
    </div>
  );
}
