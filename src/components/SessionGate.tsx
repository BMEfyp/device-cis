import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { destroySession, getSession, SESSION_COOKIE } from "@/lib/auth";

/** Hard check: cookie must match a live DB session. */
export async function SessionGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (token) await destroySession(token);
    redirect("/login");
  }
  return <>{children}</>;
}
