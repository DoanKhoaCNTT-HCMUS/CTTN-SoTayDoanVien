import { NextRequest, NextResponse } from "next/server";
import { formatVnDate } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { answerWithRag } from "@/lib/rag";
import type { ChatMessageRecord } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      sessionId?: number | null;
      message?: string;
      regenerate?: boolean;
    };

    const query = (body.message ?? "").trim();
    if (!query) {
      return NextResponse.json(
        { error: "Vui lòng nhập nội dung câu hỏi." },
        { status: 400 }
      );
    }

    const db = getDb();
    const now = formatVnDate();
    const rag = await answerWithRag(db, query);

    let persistedSessionId = 0;
    let persistedAssistantId = Date.now();

    // Ghi nhận thống kê không bắt buộc — không bao giờ làm hỏng phản hồi AI nếu /tmp bị reset
    try {
      const user = await getCurrentUser();
      let sid = body.sessionId ?? null;
      if (sid) {
        const exists = db
          .prepare("SELECT id FROM chat_sessions WHERE id = ?")
          .get(sid);
        if (!exists) sid = null;
      }
      if (!sid) {
        const shortTitle = query.length > 54 ? `${query.slice(0, 54)}...` : query;
        const created = db
          .prepare(
            "INSERT INTO chat_sessions (user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)"
          )
          .run(user?.id ?? 1, shortTitle, now, now);
        sid = Number(created.lastInsertRowid);
      } else {
        db.prepare("UPDATE chat_sessions SET updated_at = ? WHERE id = ?").run(now, sid);
      }
      persistedSessionId = sid;

      const insertMsg = db.prepare(
        `INSERT INTO chat_messages (session_id, role, content, status, citations_json, followups_json, workflow_json, feedback, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`
      );
      if (!body.regenerate) {
        insertMsg.run(sid, "user", query, null, "[]", "[]", null, now);
      }
      const aRes = insertMsg.run(
        sid,
        "assistant",
        rag.answer,
        rag.status,
        JSON.stringify(rag.citations),
        JSON.stringify(rag.followups),
        rag.workflow ? JSON.stringify(rag.workflow) : null,
        now
      );
      persistedAssistantId = Number(aRes.lastInsertRowid);
    } catch (persistErr) {
      console.warn("[POST /api/chat] skip stats log:", persistErr);
    }

    const assistantMessage: ChatMessageRecord = {
      id: persistedAssistantId,
      session_id: persistedSessionId,
      role: "assistant",
      content: rag.answer,
      status: rag.status,
      citations: rag.citations,
      followups: rag.followups,
      workflow: rag.workflow ?? null,
      feedback: null,
      created_at: now,
    };

    return NextResponse.json({
      assistantMessage,
      engine: rag.engine,
      model: rag.model,
      retrievalMode: rag.retrievalMode,
      embeddingModel: rag.embeddingModel,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/chat] error:", err);
    return NextResponse.json(
      { error: `Trợ lý AI không thể xử lý câu hỏi lúc này (${msg}).` },
      { status: 500 }
    );
  }
}
