import { NextRequest, NextResponse } from "next/server";
import { formatVnDate, plain } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { answerWithRag } from "@/lib/rag";
import type { ChatMessageRecord, ChatSessionRecord } from "@/lib/types";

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
    const user = await getCurrentUser();
    const now = formatVnDate();

    let sessionId = body.sessionId ?? null;
    if (sessionId) {
      const exists = db
        .prepare("SELECT id FROM chat_sessions WHERE id = ?")
        .get(sessionId);
      if (!exists) sessionId = null;
    }

    if (!sessionId) {
      const shortTitle = query.length > 54 ? `${query.slice(0, 54)}...` : query;
      const created = db
        .prepare(
          "INSERT INTO chat_sessions (user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)"
        )
        .run(user?.id ?? 1, shortTitle, now, now);
      sessionId = Number(created.lastInsertRowid);
    } else {
      db.prepare("UPDATE chat_sessions SET updated_at = ? WHERE id = ?").run(
        now,
        sessionId
      );
    }

    const insertMsg = db.prepare(
      `INSERT INTO chat_messages (session_id, role, content, status, citations_json, followups_json, workflow_json, feedback, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`
    );

    let userMessage: ChatMessageRecord | null = null;
    if (!body.regenerate) {
      const uRes = insertMsg.run(sessionId, "user", query, null, "[]", "[]", null, now);
      userMessage = {
        id: Number(uRes.lastInsertRowid),
        session_id: sessionId,
        role: "user",
        content: query,
        status: null,
        citations: [],
        followups: [],
        workflow: null,
        feedback: null,
        created_at: now,
      };
    }

    const rag = await answerWithRag(db, query);

    const aRes = insertMsg.run(
      sessionId,
      "assistant",
      rag.answer,
      rag.status,
      JSON.stringify(rag.citations),
      JSON.stringify(rag.followups),
      rag.workflow ? JSON.stringify(rag.workflow) : null,
      now
    );

    const assistantMessage: ChatMessageRecord = {
      id: Number(aRes.lastInsertRowid),
      session_id: sessionId,
      role: "assistant",
      content: rag.answer,
      status: rag.status,
      citations: rag.citations,
      followups: rag.followups,
      workflow: rag.workflow ?? null,
      feedback: null,
      created_at: now,
    };

    const session = plain<ChatSessionRecord>(
      db.prepare("SELECT * FROM chat_sessions WHERE id = ?").get(sessionId)
    );

    return NextResponse.json({
      session,
      userMessage,
      assistantMessage,
      engine: rag.engine,
      model: rag.model,
      retrievalMode: rag.retrievalMode,
      embeddingModel: rag.embeddingModel,
    });
  } catch {
    return NextResponse.json(
      { error: "Trợ lý AI không thể xử lý câu hỏi lúc này." },
      { status: 500 }
    );
  }
}
