import { NextResponse } from "next/server";
import { AuthError, requireSession } from "./auth";

export async function requireApiSession(): Promise<NextResponse | null> {
  try {
    await requireSession();
    return null;
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    throw error;
  }
}
