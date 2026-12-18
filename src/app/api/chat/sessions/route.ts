import { NextRequest, NextResponse } from "next/server";
import { formatVnDate, plain, plainAll } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import type { ChatSessionRecord } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const sessions = plainAll<ChatSessionRecord>(
    db
      .prepare("SELECT * FROM chat_sessions ORDER BY id DESC LIMIT 30")
      .all()
  );
  return NextResponse.json({ sessions });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const user = await getCurrentUser();
  let title = "Cuộc trò chuyện mới";
  try {
    const body = (await req.json()) as { title?: string };
    if (body.title?.trim()) title = body.title.trim();
  } catch {
    // body tùy chọn
  }

  const now = formatVnDate();
  const res = db
    .prepare(
      "INSERT INTO chat_sessions (user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)"
    )
    .run(user?.id ?? 1, title, now, now);

  const session = plain<ChatSessionRecord>(
    db
      .prepare("SELECT * FROM chat_sessions WHERE id = ?")
      .get(Number(res.lastInsertRowid))
  );

  return NextResponse.json({ session }, { status: 201 });
}
