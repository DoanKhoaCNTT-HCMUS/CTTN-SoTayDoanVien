import fs from "node:fs";
import path from "node:path";
import { formatVnDate, getKnowledgeBaseDir, type SqliteDatabase } from "./db";
import { KB_PDF_TRANSCRIPTS } from "./kb-pdf-transcripts";
import { extractDocxText, extractXlsxText, stripEmailHeaders } from "./office-parser";
import { normalizeVietnamese, syncDocumentToRag } from "./rag";

export interface KbSyncResult {
  kbDir: string;
  exists: boolean;
  added: number;
  updated: number;
  unchanged: number;
  skipped: number;
  skippedFiles: string[];
  syncedFiles: string[];
}

interface KnownDocMeta {
  code: string;
  title: string;
  category: string;
  issuer: string;
  issued_date?: string;
  summary?: string;
}

const KNOWN_KB_METADATA: Record<string, KnownDocMeta> = {
  "Đoàn phí/4. ĐOÀN PHÍ/Thu Đoàn phí.docx": {
    code: "TB-ĐP/ĐCNT-01",
    title: "Thông báo triển khai thu và hoàn trả 2/3 Đoàn phí năm học 2026 - 2027 và 2027 - 2028",
    category: "Đoàn phí và quản lý Đoàn viên",
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "14/12/2026",
    summary:
      "Hướng dẫn Chi đoàn thu và nộp Đoàn phí 2 năm học 2026-2027 & 2027-2028 về Đoàn Khoa; Đoàn Khoa giữ 1/3 và hoàn trả 2/3 cho Chi đoàn hoạt động; hạn chót 19/12/2026.",
  },
  "Đoàn phí/4. ĐOÀN PHÍ/Giữ Đoàn phí.docx": {
    code: "TB-ĐP/ĐCNT-02",
    title: "Phương án cấn trừ và giữ Đoàn phí đối với các Chi đoàn khóa tuyển 2025",
    category: "Đoàn phí và quản lý Đoàn viên",
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "14/12/2026",
    summary:
      "Phương án thống nhất cho Chi đoàn khóa tuyển 2025: Đoàn Khoa giữ 2/3 Đoàn phí năm học 2025-2026 để cấn trừ phần phải nộp trong 2 năm 2026-2027 & 2027-2028; Chi đoàn tự quản lý 100% quỹ thu mới.",
  },
  "Chi Đoàn/Biên bản họp Giao Ban lần 1.md": {
    code: "BB-GB01/ĐCNT",
    title: "Biên bản họp Giao ban Chi đoàn lần 1 (Quy trình tổ chức hoạt động & Đoàn phí)",
    category: "Nghiệp vụ công tác Đoàn",
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "14/01/2026",
    summary:
      "Thống nhất quy trình tổ chức hoạt động Chi đoàn (nộp Kế hoạch + Dự trù kinh phí về bch.doankhoa.itus@gmail.com trước 1 tuần, phản hồi trong 2 ngày, báo cáo sau 1 tuần) và hạn Đoàn phí 19/12/2026.",
  },
  "Chi Đoàn/Quy chuẩn/CÁC QUY CHUẨN/CONTENT QUY CHUẨN.docx": {
    code: "QC-TT01/ĐCNT",
    title: "Quy chuẩn Truyền thông Đoàn Khoa CNTT — Content (Nội dung & Cách đặt tên bài viết)",
    category: "Văn bản hướng dẫn",
    issuer: "Ban Truyền thông Đoàn - Hội Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "Chi Đoàn/Quy chuẩn/CÁC QUY CHUẨN/DESIGN QUY CHUẨN.docx": {
    code: "QC-TT02/ĐCNT",
    title: "Quy chuẩn Truyền thông Đoàn Khoa CNTT — Design (Nhận diện & Thiết kế ấn phẩm)",
    category: "Văn bản hướng dẫn",
    issuer: "Ban Truyền thông Đoàn - Hội Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "Chi Đoàn/Quy chuẩn/CÁC QUY CHUẨN/FORM QUY CHUẨN.docx": {
    code: "QC-TT03/ĐCNT",
    title: "Quy chuẩn Truyền thông Đoàn Khoa CNTT — Form (Biểu mẫu đăng ký & Khảo sát trực tuyến)",
    category: "Văn bản hướng dẫn",
    issuer: "Ban Truyền thông Đoàn - Hội Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "Chi Đoàn/Quy chuẩn/CÁC QUY CHUẨN/PHOTO QUY CHUẨN.docx": {
    code: "QC-TT04/ĐCNT",
    title: "Quy chuẩn Truyền thông Đoàn Khoa CNTT — Photo (Chụp ảnh, lưu trữ & chú thích tư liệu)",
    category: "Văn bản hướng dẫn",
    issuer: "Ban Truyền thông Đoàn - Hội Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "Chi Đoàn/Quy chuẩn/CÁC QUY CHUẨN/VIDEO QUY CHUẨN.docx": {
    code: "QC-TT05/ĐCNT",
    title: "Quy chuẩn Truyền thông Đoàn Khoa CNTT — Video (Quay dựng, định dạng & xuất bản)",
    category: "Văn bản hướng dẫn",
    issuer: "Ban Truyền thông Đoàn - Hội Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "Chi Đoàn/Mẫu KH + DTKP/Mẫu KH + DTKP/MẪU KẾ HOẠCH.docx": {
    code: "BM-KH/ĐCNT",
    title: "Biểu mẫu Kế hoạch tổ chức chương trình / hoạt động Chi đoàn Khoa CNTT",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "Chi Đoàn/Mẫu KH + DTKP/Mẫu KH + DTKP/MẪU BIÊN BẢN HỌP.docx": {
    code: "BM-BBH/ĐCNT",
    title: "Biểu mẫu Biên bản họp Chi đoàn / Ban Chấp hành Khoa CNTT",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "Chi Đoàn/Mẫu KH + DTKP/Mẫu KH + DTKP/MẪU DỰ TRÙ KINH PHÍ.xlsx": {
    code: "BM-DTKP/ĐCNT",
    title: "Biểu mẫu Bảng dự trù kinh phí tổ chức hoạt động Chi đoàn Khoa CNTT",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "Chi Đoàn/Mẫu KH + DTKP/Mẫu KH + DTKP/Bản sao của Mẫu TIMELINE TRUYỀN THÔNG.xlsx": {
    code: "BM-TLTT/ĐCNT",
    title: "Biểu mẫu Timeline truyền thông sự kiện và hoạt động Chi đoàn Khoa CNTT",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Ban Truyền thông Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "GIẤY TỜ/GIẤY TỜ/BIÊN BẢN HỌP CHI ĐOÀN/[Mau]_BB hop CD xet phat trien dang.docx": {
    code: "BM-PTĐ01/ĐCNT",
    title: "Mẫu Biên bản họp Chi đoàn xét giới thiệu Đoàn viên ưu tú phát triển Đảng",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "GIẤY TỜ/GIẤY TỜ/BIÊN BẢN HỌP CHI ĐOÀN/[Mẫu CĐCT]BBCĐ-HoTen.docx": {
    code: "BM-CĐCT01/ĐCNT",
    title: "Mẫu Biên bản họp Chi đoàn xét chuyển Đảng chính thức cho Đảng viên dự bị",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "GIẤY TỜ/GIẤY TỜ/CHUYỂN ĐẢNG CHÍNH THỨC/[Mẫu CĐCT]BBĐK-HoTen.docx": {
    code: "BM-CĐCT02/ĐCNT",
    title: "Mẫu Biên bản họp Đoàn Khoa xét chuyển Đảng chính thức",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "GIẤY TỜ/GIẤY TỜ/PHÁT TRIỂN ĐẢNG/[Mau]_BB hop DK xet phat trien dang.docx": {
    code: "BM-PTĐ02/ĐCNT",
    title: "Mẫu Biên bản họp Đoàn Khoa xét giới thiệu Đoàn viên ưu tú phát triển Đảng",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "GIẤY TỜ/GIẤY TỜ/PHÁT TRIỂN ĐẢNG/[Mau]_NQ gioi thieu DVUT vao dang.docx": {
    code: "BM-PTĐ03/ĐCNT",
    title: "Mẫu Nghị quyết giới thiệu Đoàn viên ưu tú vào Đảng Cộng sản Việt Nam",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: "01/11/2026",
  },
  "ĐRL/ĐIỂM RÈN LUYỆN 2026 - 2027/09-HD_Quy trình ghi nhận hoạt động Đoàn - Hội NH 2025 - 2026.docx": {
    code: "09-HD/ĐTN",
    title: "Hướng dẫn Quy trình ghi nhận sinh viên tham gia hoạt động Đoàn - Hội Trường ĐH KHTN",
    category: "Văn bản hướng dẫn",
    issuer: "Ban Chấp hành Đoàn Trường ĐH KHTN, ĐHQG-HCM",
    issued_date: "01/10/2025",
  },
  "ĐRL/ĐIỂM RÈN LUYỆN 2026 - 2027/Mẫu 2_VIẾT TẮT TÊN ĐƠN VỊ - Tên hoạt động - HK...-NH25-26.docx": {
    code: "BM-ĐRL01/ĐTN",
    title: "Mẫu 2 — Danh sách sinh viên tham gia hoạt động ghi nhận Điểm rèn luyện (DOCX)",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Đoàn Trường - Hội Sinh viên Trường ĐH KHTN",
    issued_date: "01/10/2025",
  },
  "ĐRL/ĐIỂM RÈN LUYỆN 2026 - 2027/[MẪU] Tên đơn vị - Tên hoạt động.xlsx": {
    code: "BM-ĐRL02/ĐTN",
    title: "Biểu mẫu nhập liệu hoạt động ghi nhận Điểm rèn luyện sinh viên (XLSX)",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Đoàn Trường - Hội Sinh viên Trường ĐH KHTN",
    issued_date: "01/10/2025",
  },
};

const SUPPORTED_EXTENSIONS = new Set([".md", ".txt", ".docx", ".xlsx", ".pdf"]);
const IGNORED_EXTENSIONS = new Set([".zip", ".rar", ".7z", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"]);

function formatFileSizeLabel(bytes: number, ext: string): string {
  const cleanExt = ext.replace(".", "").toUpperCase();
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB ${cleanExt}`;
  }
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB ${cleanExt}`;
}

function isPrivacyOrIgnoredPath(relPath: string): boolean {
  const norm = normalizeVietnamese(relPath);
  if (
    norm.includes("file responses") ||
    norm.includes("cau tra loi") ||
    norm.includes("dlsv") ||
    norm.includes("du lieu sinh vien") ||
    norm.includes("danh sach sinh vien") ||
    norm.includes("gop y dieu chinh")
  ) {
    return true;
  }
  const ext = path.extname(relPath).toLowerCase();
  if (IGNORED_EXTENSIONS.has(ext) || !SUPPORTED_EXTENSIONS.has(ext)) {
    return true;
  }
  return false;
}

function isStudentRosterPiiContent(ext: string, content: string): boolean {
  if (ext !== ".xlsx") return false;
  if (content.length > 80_000) return true;
  const headNorm = normalizeVietnamese(content.slice(0, 500));
  const lineCount = content.split(/\r?\n/).length;
  return (
    lineCount > 10 &&
    headNorm.includes("mssv") &&
    (headNorm.includes("ho ten") || headNorm.includes("ho va ten"))
  );
}

function collectFilesRecursive(rootDir: string, currentDir: string, acc: string[]): void {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith("~$") || entry.name.startsWith(".")) {
      continue;
    }
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      collectFilesRecursive(rootDir, fullPath, acc);
    } else if (entry.isFile()) {
      const rel = path.relative(rootDir, fullPath).split(path.sep).join("/");
      acc.push(rel);
    }
  }
}

function inferCategory(relPath: string): string {
  const norm = normalizeVietnamese(relPath);
  if (norm.includes("tnttttlb") || norm.includes("thanh nien tien tien") || norm.includes("khen thuong")) {
    return "Danh hiệu và khen thưởng";
  }
  if (norm.includes("doan phi")) {
    return "Đoàn phí và quản lý Đoàn viên";
  }
  if (norm.includes("quy chuan")) {
    return "Văn bản hướng dẫn";
  }
  if (norm.includes("mau") || norm.includes("giay to") || norm.includes("phat trien dang") || norm.includes("chuyen dang")) {
    return "Biểu mẫu và hồ sơ";
  }
  return "Nghiệp vụ công tác Đoàn";
}

function buildFallbackMeta(relPath: string, content: string): KnownDocMeta {
  const baseName = path.basename(relPath, path.extname(relPath));
  const slug = normalizeVietnamese(baseName)
    .toUpperCase()
    .replace(/\s+/g, "-")
    .slice(0, 14);

  const summarySource = content.replace(/\s+/g, " ").trim();
  const summary =
    summarySource.length > 220 ? `${summarySource.slice(0, 217)}...` : summarySource || baseName;

  return {
    code: `KB-${slug || "DOC"}`,
    title: baseName.replace(/_/g, " "),
    category: inferCategory(relPath),
    issuer: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    issued_date: formatVnDate(),
    summary,
  };
}

function buildSummary(explicitSummary: string | undefined, content: string, fallbackTitle: string): string {
  if (explicitSummary) return explicitSummary;
  const compact = content.replace(/\s+/g, " ").trim();
  if (!compact) return fallbackTitle;
  return compact.length > 230 ? `${compact.slice(0, 227)}...` : compact;
}

/**
 * Quét thư mục `D:\DK-LCH\CTTN\knowledge-base` và đồng bộ idempotent vào bảng `documents` + `document_chunks`.
 * Tự động lọc bỏ mọi file phản hồi cá nhân / hình ảnh minh chứng chứa PII.
 */
export function syncKnowledgeBaseFromDisk(
  db: SqliteDatabase,
  options?: { force?: boolean }
): KbSyncResult {
  const kbDir = getKnowledgeBaseDir();
  if (!fs.existsSync(kbDir)) {
    return {
      kbDir,
      exists: false,
      added: 0,
      updated: 0,
      unchanged: 0,
      skipped: 0,
      skippedFiles: [],
      syncedFiles: [],
    };
  }

  const allFiles: string[] = [];
  collectFilesRecursive(kbDir, kbDir, allFiles);
  allFiles.sort();

  const result: KbSyncResult = {
    kbDir,
    exists: true,
    added: 0,
    updated: 0,
    unchanged: 0,
    skipped: 0,
    skippedFiles: [],
    syncedFiles: [],
  };

  let synced199Qd = false;

  const findExistingStmt = db.prepare(
    "SELECT id, source_mtime FROM documents WHERE source_file = ? LIMIT 1"
  );
  const deleteBySourceStmt = db.prepare("DELETE FROM documents WHERE source_file = ?");
  const insertStmt = db.prepare(
    `INSERT INTO documents (
      code, title, category, issuer, issued_date, summary, content,
      status, rag_indexed, file_size, download_count, view_count,
      created_by, approved_by, updated_at, source_file, source_mtime
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'approved', 0, ?, 0, 0, ?, ?, ?, ?, ?)`
  );
  const updateStmt = db.prepare(
    `UPDATE documents
     SET code = ?, title = ?, category = ?, issuer = ?, issued_date = ?,
         summary = ?, content = ?, status = 'approved', file_size = ?,
         approved_by = ?, updated_at = ?, source_mtime = ?
     WHERE id = ?`
  );

  for (const relPath of allFiles) {
    if (isPrivacyOrIgnoredPath(relPath)) {
      deleteBySourceStmt.run(relPath);
      result.skipped++;
      result.skippedFiles.push(relPath);
      continue;
    }

    const fullPath = path.join(kbDir, ...relPath.split("/"));
    const ext = path.extname(relPath).toLowerCase();

    try {
      const stat = fs.statSync(fullPath);
      const mtimeMs = Math.trunc(stat.mtimeMs);
      const fileSizeLabel = formatFileSizeLabel(stat.size, ext);

      const existing = findExistingStmt.get(relPath) as
        | { id: number; source_mtime: number | null }
        | undefined;

      if (!options?.force && existing && existing.source_mtime === mtimeMs) {
        if (relPath === "TN&TTTTLTLB/199-QD-DTN.pdf") {
          synced199Qd = true;
        }
        result.unchanged++;
        continue;
      }

      let meta: KnownDocMeta | undefined = KNOWN_KB_METADATA[relPath];
      let content = "";

      if (ext === ".pdf") {
        const pdfEntry = KB_PDF_TRANSCRIPTS[relPath];
        if (pdfEntry) {
          meta = pdfEntry;
          content = pdfEntry.content;
        } else {
          // Hỗ trợ sidecar .md/.txt cùng tên nếu người dùng bổ sung PDF scan mới sau này
          const baseNoExt = fullPath.slice(0, -ext.length);
          const sidecarMd = `${baseNoExt}.md`;
          const sidecarTxt = `${baseNoExt}.txt`;
          if (fs.existsSync(sidecarMd)) {
            content = fs.readFileSync(sidecarMd, "utf8").trim();
          } else if (fs.existsSync(sidecarTxt)) {
            content = fs.readFileSync(sidecarTxt, "utf8").trim();
          }
        }
      } else if (ext === ".md" || ext === ".txt") {
        content = fs.readFileSync(fullPath, "utf8").trim();
      } else if (ext === ".docx") {
        const rawText = extractDocxText(fullPath);
        content =
          normalizeVietnamese(relPath).includes("doan phi") ||
          /^(Đến|Cc|Bcc|Gmail)\s*:/im.test(rawText)
            ? stripEmailHeaders(rawText)
            : rawText;
      } else if (ext === ".xlsx") {
        content = extractXlsxText(fullPath);
      }

      if (
        !content ||
        content.trim().length < 60 ||
        isStudentRosterPiiContent(ext, content)
      ) {
        deleteBySourceStmt.run(relPath);
        result.skipped++;
        result.skippedFiles.push(relPath);
        continue;
      }

      if (!meta) {
        meta = buildFallbackMeta(relPath, content);
      }

      const issuedDate = meta.issued_date ?? formatVnDate(stat.mtime);
      const summary = buildSummary(meta.summary, content, meta.title);
      const today = formatVnDate();

      if (existing) {
        updateStmt.run(
          meta.code,
          meta.title,
          meta.category,
          meta.issuer,
          issuedDate,
          summary,
          content,
          fileSizeLabel,
          "Ban Điều hành CTTN (Auto KB Sync)",
          today,
          mtimeMs,
          existing.id
        );
        syncDocumentToRag(db, existing.id);
        result.updated++;
      } else {
        const ins = insertStmt.run(
          meta.code,
          meta.title,
          meta.category,
          meta.issuer,
          issuedDate,
          summary,
          content,
          fileSizeLabel,
          "Ban Điều hành CTTN",
          "Ban Điều hành CTTN (Auto KB Sync)",
          today,
          relPath,
          mtimeMs
        );
        syncDocumentToRag(db, Number(ins.lastInsertRowid));
        result.added++;
      }

      result.syncedFiles.push(relPath);
      if (relPath === "TN&TTTTLTLB/199-QD-DTN.pdf") {
        synced199Qd = true;
      }
    } catch (err) {
      console.error(`[KB Sync] Lỗi đọc file "${relPath}":`, err instanceof Error ? err.message : err);
      result.skipped++;
      result.skippedFiles.push(relPath);
    }
  }

  // Nếu đã có văn bản thật 199-QĐ/ĐTN từ knowledge-base -> loại bỏ bản giả lập cũ 22-HD/ĐTN
  if (synced199Qd) {
    db.prepare("DELETE FROM documents WHERE code = ? AND source_file IS NULL").run("22-HD/ĐTN");
  }

  return result;
}
