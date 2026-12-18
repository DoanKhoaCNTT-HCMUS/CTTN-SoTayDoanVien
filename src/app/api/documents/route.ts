import { NextRequest, NextResponse } from "next/server";
import { formatVnDate, plain, plainAll } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { embedPendingChunks, normalizeVietnamese, syncDocumentToRag } from "@/lib/rag";
import type { DocumentStatus, HandbookDocument } from "@/lib/types";

export async function GET(req: NextRequest) {
  const db = getDb();
  const user = await getCurrentUser();
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim();
  const category = (sp.get("category") ?? "all").trim();
  const statusParam = (sp.get("status") ?? "").trim();
  const limitParam = Number(sp.get("limit") ?? "0");

  const isAdmin = user?.role === "admin";
  let rows = plainAll<HandbookDocument>(
    db.prepare("SELECT * FROM documents ORDER BY id DESC").all()
  );

  if (!isAdmin) {
    rows = rows.filter((d) => d.status === "approved");
  } else if (statusParam && statusParam !== "all") {
    rows = rows.filter((d) => d.status === statusParam);
  }

  if (category && category !== "all") {
    rows = rows.filter((d) => d.category === category);
  }

  if (q) {
    const qNorm = normalizeVietnamese(q);
    rows = rows.filter((d) => {
      const hay = normalizeVietnamese(
        `${d.code} ${d.title} ${d.category} ${d.issuer} ${d.summary} ${d.content}`
      );
      return hay.includes(qNorm);
    });
  }

  if (limitParam > 0) {
    rows = rows.slice(0, limitParam);
  }

  return NextResponse.json({ documents: rows, total: rows.length });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = (await req.json()) as {
      code?: string;
      title?: string;
      category?: string;
      issuer?: string;
      issued_date?: string;
      summary?: string;
      content?: string;
      status?: DocumentStatus;
      file_size?: string;
    };

    const code = (body.code ?? "").trim();
    const title = (body.title ?? "").trim();
    const category = (body.category ?? "Văn bản hướng dẫn").trim();
    const issuer = (body.issuer ?? "Ban Chấp hành Đoàn Khoa CNTT").trim();
    const issuedDate = (body.issued_date ?? formatVnDate()).trim();
    const summary = (body.summary ?? "").trim();
    const content = (body.content ?? "").trim();
    const status: DocumentStatus =
      body.status === "approved" || body.status === "pending" ? body.status : "draft";

    if (!code || !title || !content) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ số hiệu, tiêu đề và nội dung văn bản." },
        { status: 400 }
      );
    }

    const db = getDb();
    const res = db
      .prepare(
        `INSERT INTO documents (
          code, title, category, issuer, issued_date, summary, content,
          status, rag_indexed, file_size, download_count, view_count,
          created_by, approved_by, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, 0, ?, ?, ?)`
      )
      .run(
        code,
        title,
        category,
        issuer,
        issuedDate,
        summary || content.slice(0, 180),
        content,
        status,
        body.file_size?.trim() || `${Math.max(120, Math.round(content.length / 4))} KB PDF`,
        auth.user.full_name,
        status === "approved" ? auth.user.full_name : null,
        formatVnDate()
      );

    const newId = Number(res.lastInsertRowid);
    if (status === "approved") {
      syncDocumentToRag(db, newId);
      await embedPendingChunks(db, { documentId: newId });
    }

    db.prepare(
      `INSERT INTO audit_logs (actor_name, actor_role, action, target_type, target_label, created_at)
       VALUES (?, ?, ?, 'document', ?, ?)`
    ).run(
      auth.user.full_name,
      auth.user.role,
      status === "approved" ? "Tạo & Đồng bộ RAG" : "Tạo văn bản mới",
      `${code} — ${title}`,
      formatVnDate()
    );

    const created = plain<HandbookDocument>(
      db.prepare("SELECT * FROM documents WHERE id = ?").get(newId)
    );
    return NextResponse.json({ document: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Không thể tạo văn bản mới." },
      { status: 500 }
    );
  }
}
