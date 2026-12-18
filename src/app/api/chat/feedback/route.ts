import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/seed";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      messageId?: number;
      feedback?: "up" | "down" | null;
    };
    const messageId = Number(body.messageId);
    if (!Number.isInteger(messageId)) {
      return NextResponse.json({ error: "Mã tin nhắn không hợp lệ." }, { status: 400 });
    }

    const feedback =
      body.feedback === "up" || body.feedback === "down" ? body.feedback : null;

    const db = getDb();
    db.prepare("UPDATE chat_messages SET feedback = ? WHERE id = ?").run(
      feedback,
      messageId
    );
    return NextResponse.json({ ok: true, feedback });
  } catch {
    return NextResponse.json(
      { error: "Không thể lưu đánh giá phản hồi." },
      { status: 500 }
    );
  }
}
