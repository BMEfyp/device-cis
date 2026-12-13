import { NextResponse } from "next/server";
import {
  createSession,
  credentialsConfigured,
  sessionCookieOptions,
  verifyCredentials,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!credentialsConfigured()) {
    return NextResponse.json(
      {
        error:
          "Login is not configured. Set ADMIN_PASSWORD, SENIOR_PASSWORD, and TECH_PASSWORD, then try again.",
      },
      { status: 503 },
    );
  }

  let body: { username?: string; password?: string };
  try {
    body = (await request.json()) as { username?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const username = String(body.username ?? "");
  const password = String(body.password ?? "");
  const user = await verifyCredentials(username, password);
  if (!user) {
    return NextResponse.json(
      { error: "Invalid user ID or password" },
      { status: 401 },
    );
  }

  const token = await createSession(user.username);
  const response = NextResponse.json({
    ok: true,
    username: user.username,
    role: user.role,
    display_name: user.display_name,
  });
  const cookie = sessionCookieOptions(token);
  response.cookies.set(cookie);
  return response;
}
