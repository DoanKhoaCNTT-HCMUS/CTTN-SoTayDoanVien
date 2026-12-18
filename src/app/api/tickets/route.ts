import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { formatVnDate, getUploadsDir, plain, plainAll } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { getCurrentUser, GUEST_FALLBACK_USER } from "@/lib/auth";
import { normalizeVietnamese } from "@/lib/rag";
import type { TicketRecord } from "@/lib/types";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".docx", ".doc", ".jpg", ".jpeg", ".png"]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export async function GET(req: NextRequest) {
  const db = getDb();
  const sp = req.nextUrl.searchParams;
  const status = (sp.get("status") ?? "all").trim();
  const category = (sp.get("category") ?? "all").trim();
  const q = (sp.get("q") ?? "").trim();

  let rows = plainAll<TicketRecord>(
    db.prepare("SELECT * FROM tickets ORDER BY id DESC").all()
  );

  if (status && status !== "all") {
    rows = rows.filter((t) => t.status === status);
  }
  if (category && category !== "all") {
    rows = rows.filter((t) => t.category === category);
  }
  if (q) {
    const qNorm = normalizeVietnamese(q);
    rows = rows.filter((t) =>
      normalizeVietnamese(
        `${t.code} ${t.title} ${t.description} ${t.category} ${t.sender_name}`
      ).includes(qNorm)
    );
  }

  return NextResponse.json({ tickets: rows, total: rows.length });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const user = (await getCurrentUser()) ?? GUEST_FALLBACK_USER;

  try {
    let category = "";
    let title = "";
    let description = "";
    let senderName = user.full_name;
    let senderBranch = user.branch_name;
    let attachmentName: string | null = null;
    let attachmentPath: string | null = null;

    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      category = String(formData.get("category") ?? "").trim();
      title = String(formData.get("title") ?? "").trim();
      description = String(formData.get("description") ?? "").trim();
      const formSender = String(formData.get("sender_name") ?? "").trim();
      const formBranch = String(formData.get("sender_branch") ?? "").trim();
      if (formSender) senderName = formSender;
      if (formBranch) senderBranch = formBranch;

      const file = formData.get("attachment");
      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_UPLOAD_BYTES) {
          return NextResponse.json(
            { error: "Tệp đính kèm vượt quá giới hạn tối đa 10MB." },
            { status: 400 }
          );
        }
        const ext = path.extname(file.name).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext)) {
          return NextResponse.json(
            { error: "Chỉ hỗ trợ định dạng PDF, DOCX, DOC, JPG, PNG." },
            { status: 400 }
          );
        }
        const safeName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
        const dest = path.join(getUploadsDir(), safeName);
        const buf = Buffer.from(await file.arrayBuffer());
        fs.writeFileSync(dest, buf);
        attachmentName = file.name;
        attachmentPath = safeName;
      }
    } else {
      const body = (await req.json()) as {
        category?: string;
        title?: string;
        description?: string;
        sender_name?: string;
        sender_branch?: string;
      };
      category = (body.category ?? "").trim();
      title = (body.title ?? "").trim();
      description = (body.description ?? "").trim();
      if (body.sender_name?.trim()) senderName = body.sender_name.trim();
      if (body.sender_branch?.trim()) senderBranch = body.sender_branch.trim();
    }

    if (!title) {
      return NextResponse.json(
        { error: "Vui lòng nhập tiêu đề câu hỏi." },
        { status: 400 }
      );
    }

    const code = `#TK-${Math.floor(8500 + Math.random() * 1400)}`;
    const now = formatVnDate();

    const res = db
      .prepare(
        `INSERT INTO tickets (
          code, user_id, sender_name, sender_branch, category, title, description,
          attachment_name, attachment_path, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Chờ tiếp nhận', ?)`
      )
      .run(
        code,
        user.id || 1,
        senderName,
        senderBranch,
        category || "Tài chính Đoàn & Đoàn phí",
        title,
        description || title,
        attachmentName,
        attachmentPath,
        now
      );

    const created = plain<TicketRecord>(
      db.prepare("SELECT * FROM tickets WHERE id = ?").get(Number(res.lastInsertRowid))
    );

    return NextResponse.json({ ticket: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Không thể gửi thắc mắc lúc này." },
      { status: 500 }
    );
  }
}
