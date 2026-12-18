import { NextRequest, NextResponse } from "next/server";
import { plain, plainAll } from "@/lib/db";
import { getDb } from "@/lib/seed";
import type {
  ChatMessageRecord,
  ChatSessionRecord,
  CitationItem,
  WorkflowGuidePayload,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RawMessageRow {
  id: number;
  session_id: number;
  role: "user" | "assistant";
  content: string;
  status: "verified" | "insufficient" | null;
  citations_json: string;
  followups_json: string;
  workflow_json?: string | null;
  feedback: "up" | "down" | null;
  created_at: string;
}

function hydrateMessage(r: RawMessageRow): ChatMessageRecord {
  let citations: CitationItem[] = [];
  let followups: string[] = [];
  let workflow: WorkflowGuidePayload | null = null;
  try {
    citations = JSON.parse(r.citations_json) as CitationItem[];
  } catch {
    citations = [];
  }
  try {
    followups = JSON.parse(r.followups_json) as string[];
  } catch {
    followups = [];
  }
  if (r.workflow_json) {
    try {
      workflow = JSON.parse(r.workflow_json) as WorkflowGuidePayload | null;
    } catch {
      workflow = null;
    }
  }
  return {
    id: r.id,
    session_id: r.session_id,
    role: r.role,
    content: r.content,
    status: r.status,
    citations,
    followups,
    workflow,
    feedback: r.feedback,
    created_at: r.created_at,
  };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const sessionId = Number(id);
  if (!Number.isInteger(sessionId)) {
    return NextResponse.json({ error: "Mã phiên không hợp lệ." }, { status: 400 });
  }

  const db = getDb();
  const session = plain<ChatSessionRecord>(
    db.prepare("SELECT * FROM chat_sessions WHERE id = ?").get(sessionId)
  );
  if (!session) {
    return NextResponse.json({ error: "Không tìm thấy phiên trò chuyện." }, { status: 404 });
  }

  const rows = plainAll<RawMessageRow>(
    db
      .prepare("SELECT * FROM chat_messages WHERE session_id = ? ORDER BY id ASC")
      .all(sessionId)
  );

  return NextResponse.json({
    session,
    messages: rows.map(hydrateMessage),
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const sessionId = Number(id);
  if (!Number.isInteger(sessionId)) {
    return NextResponse.json({ error: "Mã phiên không hợp lệ." }, { status: 400 });
  }

  const db = getDb();
  db.prepare("DELETE FROM chat_sessions WHERE id = ?").run(sessionId);
  return NextResponse.json({ ok: true });
}
