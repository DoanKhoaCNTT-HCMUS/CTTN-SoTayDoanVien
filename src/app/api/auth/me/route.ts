import { NextResponse } from "next/server";
import { getCurrentUser, GUEST_FALLBACK_USER } from "@/lib/auth";
import { getDb } from "@/lib/seed";

export async function GET() {
  getDb();
  const user = await getCurrentUser();
  return NextResponse.json({
    user: user ?? GUEST_FALLBACK_USER,
    authenticated: Boolean(user),
  });
}
