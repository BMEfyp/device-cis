import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";
import type { Role } from "./roles";
import { ROLES } from "./roles";

export const SESSION_COOKIE = "cis_session";
const SESSION_DAYS = 7;

export type SessionUser = {
  username: string;
  role: Role;
  display_name: string;
};

type SessionRow = {
  token: string;
  username: string;
  expires_at: string | Date;
};

type UserRow = {
  username: string;
  password_sha256: string;
  role: string;
  display_name: string;
};

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function hashesEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/** Optional override for the bmefyp admin account. Unset means database users only. */
function envAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() ?? "";
}

export function credentialsConfigured(): boolean {
  return true;
}

export async function verifyCredentials(
  username: string,
  password: string,
): Promise<SessionUser | null> {
  const user = username.trim().toLowerCase();
  const rows = await sql<UserRow>(
    `SELECT username, password_sha256, role, display_name FROM users WHERE username = $1`,
    [user],
  );
  const row = rows[0];
  if (row && ROLES.includes(row.role as Role)) {
    if (hashesEqual(row.password_sha256, sha256(password))) {
      return {
        username: row.username,
        role: row.role as Role,
        display_name: row.display_name,
      };
    }
  }

  // Fallback: legacy single admin via ADMIN_PASSWORD / local demo
  const adminUser = (process.env.ADMIN_USERNAME?.trim() || "bmefyp").toLowerCase();
  const adminPass = envAdminPassword();
  if (adminPass && user === adminUser && hashesEqual(sha256(password), sha256(adminPass))) {
    return {
      username: adminUser,
      role: "admin",
      display_name: "CIS Admin",
    };
  }
  return null;
}

export async function createSession(username: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql(
    `INSERT INTO sessions (token, username, expires_at) VALUES ($1, $2, $3)`,
    [token, username.trim().toLowerCase(), expires.toISOString()],
  );
  return token;
}

export async function destroySession(token: string | undefined): Promise<void> {
  if (!token) return;
  await sql(`DELETE FROM sessions WHERE token = $1`, [token]);
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await sql<SessionRow>(
    `SELECT token, username, expires_at FROM sessions WHERE token = $1`,
    [token],
  );
  const row = rows[0];
  if (!row) return null;
  const expires =
    row.expires_at instanceof Date
      ? row.expires_at
      : new Date(row.expires_at);
  if (Number.isNaN(expires.getTime()) || expires.getTime() <= Date.now()) {
    await destroySession(token);
    return null;
  }

  const users = await sql<UserRow>(
    `SELECT username, password_sha256, role, display_name FROM users WHERE username = $1`,
    [row.username],
  );
  const user = users[0];
  if (user && ROLES.includes(user.role as Role)) {
    return {
      username: user.username,
      role: user.role as Role,
      display_name: user.display_name,
    };
  }
  const adminUser = (process.env.ADMIN_USERNAME?.trim() || "bmefyp").toLowerCase();
  if (row.username === adminUser && envAdminPassword()) {
    return {
      username: adminUser,
      role: "admin",
      display_name: "CIS Admin",
    };
  }
  await destroySession(token);
  return null;
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    throw new AuthError("Unauthorized");
  }
  return session;
}

export class AuthError extends Error {
  status = 401;
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export function sessionCookieOptions(token: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}
