import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";
import { SessionGate } from "@/components/SessionGate";
import { getSession } from "@/lib/auth";
import { roleLabel } from "@/lib/roles";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SessionGate>
      <AppShell>{children}</AppShell>
    </SessionGate>
  );
}

async function AppShell({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="brand-block">
          <Link href="/" className="brand">
            Clinical Information System <span>CIS</span>
          </Link>
          <p className="brand-sub">
            Biomedical equipment registry for maintenance ops. No patient data —
            sample devices only.
            {session ? (
              <>
                {" "}
                Signed in as <span className="mono">{session.username}</span> (
                {roleLabel(session.role)}).
              </>
            ) : null}
          </p>
        </div>
        <nav className="nav-links" aria-label="Primary">
          <Link className="btn btn-ghost" href="/">
            Devices
          </Link>
          <Link className="btn btn-ghost" href="/pm-schedule">
            PM schedule
          </Link>
          <Link className="btn btn-ghost" href="/passes">
            Passes
          </Link>
          <Link className="btn btn-ghost" href="/tickets">
            Tickets
          </Link>
          <Link className="btn btn-ghost" href="/parts">
            Parts
          </Link>
          <Link className="btn btn-ghost" href="/audit">
            Audit
          </Link>
          <Link className="btn btn-primary" href="/scan/camera">
            Camera scan
          </Link>
          <LogoutButton />
        </nav>
      </header>
      {children}
    </div>
  );
}
