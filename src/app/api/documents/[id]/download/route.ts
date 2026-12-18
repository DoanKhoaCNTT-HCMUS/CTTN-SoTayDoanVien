import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getKnowledgeBaseDir, plain } from "@/lib/db";
import { getDb } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { normalizeVietnamese } from "@/lib/rag";
import type { HandbookDocument } from "@/lib/types";

const CONTENT_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function makeAsciiFilename(name: string): string {
  const ext = path.extname(name);
  const base = path.basename(name, ext);
  const asciiBase = normalizeVietnamese(base).replace(/\s+/g, "_") || "document";
  const asciiExt = ext.replace(/[^a-zA-Z0-9.]/g, "");
  return `${asciiBase}${asciiExt}`;
}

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

  db.prepare("UPDATE documents SET download_count = download_count + 1 WHERE id = ?").run(docId);

  // Ưu tiên trả về file gốc từ thư mục knowledge-base nếu tồn tại và hợp lệ
  if (doc.source_file) {
    const kbRoot = path.resolve(getKnowledgeBaseDir());
    const targetPath = path.resolve(kbRoot, ...doc.source_file.split("/"));
    const isInsideKb =
      targetPath.startsWith(`${kbRoot}${path.sep}`) && fs.existsSync(targetPath);

    if (isInsideKb && fs.statSync(targetPath).isFile()) {
      const ext = path.extname(targetPath).toLowerCase();
      const contentType = CONTENT_TYPES[ext] ?? "application/octet-stream";
      const originalName = path.basename(targetPath);
      const asciiFallback = makeAsciiFilename(originalName);
      const fileBuffer = fs.readFileSync(targetPath);

      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(
            originalName
          )}`,
        },
      });
    }
  }

  const bodyText = [
    "ĐOÀN TNCS HỒ CHÍ MINH — KHOA CÔNG NGHỆ THÔNG TIN",
    "TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN, ĐHQG-HCM",
    "======================================================================",
    `Số hiệu: ${doc.code}`,
    `Cơ quan ban hành: ${doc.issuer}`,
    `Ngày ban hành: ${doc.issued_date}`,
    `Danh mục: ${doc.category}`,
    `Trạng thái: ${doc.status === "approved" ? "Đã xác thực RAG" : doc.status}`,
    "======================================================================",
    "",
    doc.title.toUpperCase(),
    "",
    `Tóm tắt: ${doc.summary}`,
    "",
    "NỘI DUNG CHÍNH THỨC:",
    "----------------------------------------------------------------------",
    doc.content,
    "",
    "----------------------------------------------------------------------",
    "Xuất từ Công trình thanh niên 'Sổ tay Đoàn viên thông minh' (Nhiệm kỳ 2025 - 2027).",
  ].join("\n");

  const safeSlug = makeAsciiFilename(`${doc.code}.txt`);
  return new NextResponse(bodyText, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeSlug}"`,
    },
  });
}
