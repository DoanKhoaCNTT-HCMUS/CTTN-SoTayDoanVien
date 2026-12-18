import { NextRequest, NextResponse } from "next/server";
import { formatVnDate, plain } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { requireOfficerOrAdmin } from "@/lib/auth";
import { embedPendingChunks, syncDocumentToRag } from "@/lib/rag";
import type { TicketRecord, TicketStatus } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOfficerOrAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const ticketId = Number(id);
  if (!Number.isInteger(ticketId)) {
    return NextResponse.json({ error: "Mã phiếu không hợp lệ." }, { status: 400 });
  }

  const db = getDb();
  const ticket = plain<TicketRecord>(
    db.prepare("SELECT * FROM tickets WHERE id = ?").get(ticketId)
  );
  if (!ticket) {
    return NextResponse.json({ error: "Không tìm thấy phiếu thắc mắc." }, { status: 404 });
  }

  try {
    const body = (await req.json()) as {
      status?: TicketStatus;
      admin_reply?: string;
      promoteToKnowledge?: boolean;
    };

    const nextReply =
      body.admin_reply !== undefined ? body.admin_reply.trim() : ticket.admin_reply;
    const nextStatus: TicketStatus =
      body.status ??
      (nextReply && nextReply.length > 0 ? "Đã phản hồi" : ticket.status);
    const now = formatVnDate();

    let promotedDocId = ticket.promoted_doc_id;
    if (body.promoteToKnowledge && nextReply && !promotedDocId) {
      const faqCode = `FAQ-${ticket.code.replace("#", "")}`;
      const docContent = `Câu hỏi từ Đoàn viên (${ticket.category}):\n${ticket.title}\n\nMô tả chi tiết:\n${ticket.description}\n\nGiải đáp chính thức của ${auth.user.full_name} (${auth.user.position_title}):\n${nextReply}`;
      const docRes = db
        .prepare(
          `INSERT INTO documents (
            code, title, category, issuer, issued_date, summary, content,
            status, rag_indexed, file_size, download_count, view_count,
            created_by, approved_by, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'approved', 0, 'FAQ Đã kiểm duyệt', 0, 0, ?, ?, ?)`
        )
        .run(
          faqCode,
          `Giải đáp: ${ticket.title}`,
          "Văn bản hướng dẫn",
          "Ban Chấp hành Đoàn Khoa CNTT",
          now,
          nextReply.slice(0, 180),
          docContent,
          auth.user.full_name,
          auth.user.full_name,
          now
        );
      promotedDocId = Number(docRes.lastInsertRowid);
      syncDocumentToRag(db, promotedDocId);
      await embedPendingChunks(db, { documentId: promotedDocId });
    }

    db.prepare(
      `UPDATE tickets
       SET status = ?, admin_reply = ?, replied_by = ?, replied_at = ?, promoted_doc_id = ?
       WHERE id = ?`
    ).run(
      nextStatus,
      nextReply,
      nextReply ? `${auth.user.full_name} (${auth.user.position_title})` : ticket.replied_by,
      nextReply ? now : ticket.replied_at,
      promotedDocId,
      ticketId
    );

    db.prepare(
      `INSERT INTO audit_logs (actor_name, actor_role, action, target_type, target_label, created_at)
       VALUES (?, ?, ?, 'ticket', ?, ?)`
    ).run(
      auth.user.full_name,
      auth.user.role,
      body.promoteToKnowledge ? "Phản hồi & Đồng bộ FAQ vào RAG" : `Cập nhật phiếu (${nextStatus})`,
      `${ticket.code} — ${ticket.title}`,
      now
    );

    const updated = plain<TicketRecord>(
      db.prepare("SELECT * FROM tickets WHERE id = ?").get(ticketId)
    );
    return NextResponse.json({ ticket: updated });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật phản hồi phiếu." },
      { status: 500 }
    );
  }
}
