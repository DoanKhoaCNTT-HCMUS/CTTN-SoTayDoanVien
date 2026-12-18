import { NextRequest, NextResponse } from "next/server";
import { formatVnDate, plain } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { syncDocumentToRag, embedPendingChunks } from "@/lib/rag";
import type { DocumentStatus, HandbookDocument } from "@/lib/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const docId = Number(id);
  if (!Number.isInteger(docId)) {
    return NextResponse.json({ error: "Mã văn bản không hợp lệ." }, { status: 400 });
  }

  const db = getDb();
  const user = await getCurrentUser();
  const doc = plain<HandbookDocument>(
    db.prepare("SELECT * FROM documents WHERE id = ?").get(docId)
  );

  if (!doc || (doc.status !== "approved" && user?.role !== "admin")) {
    return NextResponse.json({ error: "Không tìm thấy văn bản." }, { status: 404 });
  }

  db.prepare("UPDATE documents SET view_count = view_count + 1 WHERE id = ?").run(docId);
  const updated = plain<HandbookDocument>(
    db.prepare("SELECT * FROM documents WHERE id = ?").get(docId)
  );

  return NextResponse.json({ document: updated });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const docId = Number(id);
  if (!Number.isInteger(docId)) {
    return NextResponse.json({ error: "Mã văn bản không hợp lệ." }, { status: 400 });
  }

  const db = getDb();
  const existing = plain<HandbookDocument>(
    db.prepare("SELECT * FROM documents WHERE id = ?").get(docId)
  );
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy văn bản." }, { status: 404 });
  }

  try {
    const body = (await req.json()) as {
      action?: "approve_and_sync" | "save_draft" | "edit";
      code?: string;
      title?: string;
      category?: string;
      issuer?: string;
      issued_date?: string;
      summary?: string;
      content?: string;
      status?: DocumentStatus;
    };

    const nextCode = body.code?.trim() || existing.code;
    const nextTitle = body.title?.trim() || existing.title;
    const nextCategory = body.category?.trim() || existing.category;
    const nextIssuer = body.issuer?.trim() || existing.issuer;
    const nextDate = body.issued_date?.trim() || existing.issued_date;
    const nextSummary = body.summary?.trim() || existing.summary;
    const nextContent = body.content?.trim() || existing.content;

    let nextStatus: DocumentStatus = existing.status;
    let nextApprovedBy = existing.approved_by;

    if (body.action === "approve_and_sync") {
      nextStatus = "approved";
      nextApprovedBy = auth.user.full_name;
    } else if (body.action === "save_draft") {
      nextStatus = "draft";
      nextApprovedBy = null;
    } else if (body.status) {
      nextStatus = body.status;
      if (nextStatus === "approved") nextApprovedBy = auth.user.full_name;
    }

    db.prepare(
      `UPDATE documents
       SET code = ?, title = ?, category = ?, issuer = ?, issued_date = ?,
           summary = ?, content = ?, status = ?, approved_by = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      nextCode,
      nextTitle,
      nextCategory,
      nextIssuer,
      nextDate,
      nextSummary,
      nextContent,
      nextStatus,
      nextApprovedBy,
      formatVnDate(),
      docId
    );

    const chunkCount = syncDocumentToRag(db, docId);
    if (nextStatus === "approved" && chunkCount > 0) {
      await embedPendingChunks(db, { documentId: docId });
    }

    db.prepare(
      `INSERT INTO audit_logs (actor_name, actor_role, action, target_type, target_label, created_at)
       VALUES (?, ?, ?, 'document', ?, ?)`
    ).run(
      auth.user.full_name,
      auth.user.role,
      nextStatus === "approved"
        ? `Duyệt & Đồng bộ RAG (${chunkCount} phân đoạn)`
        : "Cập nhật văn bản",
      `${nextCode} — ${nextTitle}`,
      formatVnDate()
    );

    const updated = plain<HandbookDocument>(
      db.prepare("SELECT * FROM documents WHERE id = ?").get(docId)
    );
    return NextResponse.json({ document: updated, chunkCount });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật văn bản." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const docId = Number(id);
  if (!Number.isInteger(docId)) {
    return NextResponse.json({ error: "Mã văn bản không hợp lệ." }, { status: 400 });
  }

  const db = getDb();
  const existing = plain<HandbookDocument>(
    db.prepare("SELECT * FROM documents WHERE id = ?").get(docId)
  );
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy văn bản." }, { status: 404 });
  }

  db.prepare("DELETE FROM documents WHERE id = ?").run(docId);
  db.prepare(
    `INSERT INTO audit_logs (actor_name, actor_role, action, target_type, target_label, created_at)
     VALUES (?, ?, 'Xóa văn bản', 'document', ?, ?)`
  ).run(auth.user.full_name, auth.user.role, `${existing.code} — ${existing.title}`, formatVnDate());

  return NextResponse.json({ ok: true });
}
