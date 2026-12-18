import { plainAll, type SqliteDatabase } from "./db";
import {
  DEFAULT_EMBEDDING_MODEL,
  blobToFloat32,
  cosineSimilarityNormalized,
  embedPassagesBatch,
  embedQuery,
  float32ToBlob,
  isLocalEmbeddingEnabled,
} from "./embeddings";
import type { CitationItem, WorkflowGuidePayload } from "./types";
import { matchWorkflowForQuery } from "./workflows";

declare global {
  var __sotayEmbedSyncPromise:
    | Promise<{ embedded: number; total: number; model: string; ready: boolean }>
    | undefined;
}

const VIETNAMESE_STOPWORDS = new Set([
  "la",
  "cua",
  "va",
  "nhung",
  "cac",
  "duoc",
  "trong",
  "cho",
  "ve",
  "voi",
  "khi",
  "nhu",
  "the",
  "nao",
  "bao",
  "nhieu",
  "co",
  "khong",
  "tai",
  "de",
  "den",
  "tu",
  "mot",
  "nhung",
  "nay",
  "do",
  "sau",
  "truoc",
  "gi",
  "ai",
  "o",
  "nha",
  "hay",
  "hoac",
  "neu",
  "thi",
  "se",
  "da",
  "dang",
  "bi",
  "boi",
  "theo",
  "tren",
  "duoi",
  "vao",
  "ra",
  "len",
  "xuong",
  "ma",
  "nham",
  "giup",
  "hoi",
  "xin",
  "toi",
  "minh",
  "ban",
  "em",
  "anh",
  "chi",
  "truong",
  "hop",
  "lam",
  "sao",
  "gi",
]);

// Các cụm khái niệm chuyên biệt: nếu người dùng hỏi trực tiếp mà không có trong văn bản đã duyệt -> trả về insufficient
const SPECIFIC_POLICY_CONCEPTS: string[][] = [
  ["mien giam", "giam doan phi", "mien dong"],
  ["hoan canh kho khan", "ngheo", "can ngheo"],
  ["bao luu", "tam hoan"],
  ["ky luat", "khai tru", "canh cao"],
  ["tai tro", "kinh phi xa hoi hoa"],
];

export function normalizeVietnamese(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeMeaningful(input: string): string[] {
  const norm = normalizeVietnamese(input);
  if (!norm) return [];
  return norm
    .split(" ")
    .filter((tok) => tok.length >= 2 && !VIETNAMESE_STOPWORDS.has(tok));
}

const DOMAIN_ABBREV_RULES: Array<[RegExp, string]> = [
  [/\bdrl\b/g, "diem ren luyen"],
  [/\b(gpa|dtb)\b/g, "diem trung binh"],
  [/\b(tntt|tnttttlb)\b/g, "thanh nien tien tien lam theo loi bac"],
  [/\bdtkp\b/g, "du tru kinh phi"],
  [/\bkh\b/g, "ke hoach"],
  [/\bdvut\b/g, "doan vien uu tu"],
  [/\bcdct\b/g, "chuyen dang chinh thuc"],
  [/\bbch\b/g, "ban chap hanh"],
  [/\bctsv\b/g, "cong tac sinh vien"],
  [/\bnckh\b/g, "nghien cuu khoa hoc"],
  [/\b(tien doan|quy doan)\b/g, "doan phi"],
  [/\b(dang bo|chi bo|len dang|vao dang|ket nap dang)\b/g, "phat trien dang chuyen dang chinh thuc"],
  [/\b(chuong trinh su kien|su kien)\b/g, "to chuc hoat dong"],
  [/\bgiay to\b/g, "ke hoach ho so"],
  [/\b(gui cho ai|nop cho ai)\b/g, "gui mail"],
  [/\bsv\b/g, "sinh vien"],
];

/**
 * Mở rộng viết tắt / từ đồng nghĩa quen thuộc của sinh viên HCMUS cho nhánh Sparse BM25.
 */
export function expandDomainQuery(queryNorm: string): string {
  let out = queryNorm;
  for (const [pattern, replacement] of DOMAIN_ABBREV_RULES) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s+/g, " ").trim();
}

function stripMarkdownForEmbedding(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\((mailto:([^)]+)|https?:\/\/[^)]+)\)/gi, (_m, label: string, _href: string, mail?: string) =>
      mail ? `${label} (${mail})` : label
    )
    .replace(/[*_~`\\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
function takeOverlapLines(linesArr: string[], maxChars = 180): string[] {
  const tail: string[] = [];
  let len = 0;
  for (let i = linesArr.length - 1; i >= 0 && tail.length < 2; i--) {
    const line = linesArr[i];
    if (!line || line.length > maxChars) break;
    if (len + line.length > maxChars && tail.length > 0) break;
    tail.unshift(line);
    len += line.length;
  }
  return tail;
}

export interface DocumentChunkInput {
  section_label: string;
  chunk_index: number;
  content: string;
  normalized_text: string;
}

export function chunkDocumentContent(title: string, content: string): DocumentChunkInput[] {
  const lines = content.split(/\r?\n/);
  const chunks: DocumentChunkInput[] = [];
  let currentLabel = "Nội dung chính";
  let buffer: string[] = [];

  const majorHeadingRegex =
    /^(?:#{1,4}\s+.+|Phần\s+[IVX0-9A-Z]+|Chương\s+[IVX0-9A-Z]+|Điều\s+\d+|Mục\s+\d+|Bước\s+\d+|[IVX]+\.\s+.+|1\.\s+Quy trình.+)/i;
  const subItemRegex = /^\d+(?:\.\d+)*\.\s+[A-ZÀ-Ỹa-zà-ỹ]/;

  const stripMd = (line: string) =>
    line
      .replace(/^#{1,4}\s+/, "")
      .replace(/[*_~`\\]/g, "")
      .trim();

  const cleanHeading = (line: string) => stripMd(line).replace(/:$/, "").trim();

  const flush = (withOverlap = false) => {
    const text = buffer.join("\n").trim();
    if (!text) return;
    chunks.push({
      section_label: currentLabel,
      chunk_index: chunks.length,
      content: text,
      normalized_text: normalizeVietnamese(`${title} ${currentLabel} ${text}`),
    });
    buffer = withOverlap ? takeOverlapLines(buffer) : [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const bufLen = buffer.join("\n").length;

    if (!line) {
      if (bufLen > 650) {
        flush(true);
      }
      continue;
    }

    const plainLine = stripMd(line);
    const isMajor = majorHeadingRegex.test(plainLine);
    const isSub = !isMajor && subItemRegex.test(plainLine);

    if (isMajor && bufLen > 140) {
      flush(false);
      currentLabel = cleanHeading(line);
      buffer.push(line);
      continue;
    }

    if (isSub && bufLen > 750) {
      flush(false);
      currentLabel = cleanHeading(line);
      buffer.push(line);
      continue;
    }

    if (isMajor && buffer.length === 0) {
      currentLabel = cleanHeading(line);
    } else if (isMajor && buffer.length === 1) {
      // Nếu dòng trước là tiêu đề tài liệu ngắn (<140 ký tự), cập nhật nhãn theo mục chính mới
      currentLabel = cleanHeading(line);
    }

    if (bufLen > 1100) {
      flush(true);
    }
    buffer.push(line);
  }
  flush(false);

  if (chunks.length === 0 && content.trim()) {
    chunks.push({
      section_label: "Toàn văn",
      chunk_index: 0,
      content: content.trim(),
      normalized_text: normalizeVietnamese(`${title} ${content}`),
    });
  }

  return chunks;
}

export function syncDocumentToRag(db: SqliteDatabase, documentId: number): number {
  const doc = db
    .prepare("SELECT id, title, content, status FROM documents WHERE id = ?")
    .get(documentId) as { id: number; title: string; content: string; status: string } | undefined;

  db.prepare("DELETE FROM document_chunks WHERE document_id = ?").run(documentId);

  if (!doc || doc.status !== "approved") {
    db.prepare("UPDATE documents SET rag_indexed = 0 WHERE id = ?").run(documentId);
    return 0;
  }

  const chunks = chunkDocumentContent(doc.title, doc.content);
  const insertStmt = db.prepare(
    "INSERT INTO document_chunks (document_id, section_label, chunk_index, content, normalized_text) VALUES (?, ?, ?, ?, ?)"
  );

  for (const c of chunks) {
    insertStmt.run(documentId, c.section_label, c.chunk_index, c.content, c.normalized_text);
  }
  db.prepare("UPDATE documents SET rag_indexed = 1 WHERE id = ?").run(documentId);
  return chunks.length;
}

export function getVectorIndexStats(db: SqliteDatabase): {
  vectorizedChunks: number;
  totalChunks: number;
  embeddingModel: string;
} {
  const row = db
    .prepare(
      `SELECT
        COUNT(*) AS total_chunks,
        COALESCE(SUM(CASE WHEN dc.embedding IS NOT NULL AND dc.embedding_model = ? THEN 1 ELSE 0 END), 0) AS vec_chunks
       FROM document_chunks dc
       INNER JOIN documents d ON d.id = dc.document_id
       WHERE d.status = 'approved'`
    )
    .get(DEFAULT_EMBEDDING_MODEL) as { total_chunks: number; vec_chunks: number } | undefined;

  return {
    vectorizedChunks: Number(row?.vec_chunks ?? 0),
    totalChunks: Number(row?.total_chunks ?? 0),
    embeddingModel: DEFAULT_EMBEDDING_MODEL,
  };
}

/**
 * Vectorize toàn bộ chunk đã duyệt còn thiếu hoặc lệch model embedding.
 */
export async function embedPendingChunks(
  db: SqliteDatabase,
  options?: { documentId?: number; force?: boolean; allowRetry?: boolean }
): Promise<{ embedded: number; total: number; model: string; ready: boolean }> {
  if (!isLocalEmbeddingEnabled()) {
    return {
      embedded: 0,
      total: getVectorIndexStats(db).totalChunks,
      model: "bm25-vercel-light",
      ready: false,
    };
  }

  if (globalThis.__sotayEmbedSyncPromise && !options?.documentId) {
    return globalThis.__sotayEmbedSyncPromise;
  }

  const run = async () => {
    const baseSql = `
      SELECT
        dc.id,
        dc.section_label,
        dc.content,
        d.title AS doc_title
      FROM document_chunks dc
      INNER JOIN documents d ON d.id = dc.document_id
      WHERE d.status = 'approved'
    `;
    const params: unknown[] = [];
    let whereExtra = "";

    if (options?.documentId !== undefined) {
      whereExtra += " AND dc.document_id = ?";
      params.push(options.documentId);
    }
    if (!options?.force) {
      whereExtra += " AND (dc.embedding IS NULL OR dc.embedding_model IS NULL OR dc.embedding_model != ?)";
      params.push(DEFAULT_EMBEDDING_MODEL);
    }

    const pending = plainAll<{
      id: number;
      section_label: string;
      content: string;
      doc_title: string;
    }>(db.prepare(`${baseSql}${whereExtra} ORDER BY dc.id ASC`).all(...params));

    const statsBefore = getVectorIndexStats(db);
    if (pending.length === 0) {
      return {
        embedded: 0,
        total: statsBefore.totalChunks,
        model: DEFAULT_EMBEDDING_MODEL,
        ready: statsBefore.totalChunks > 0 && statsBefore.vectorizedChunks === statsBefore.totalChunks,
      };
    }

    const texts = pending.map(
      (p) => `${p.doc_title} — ${p.section_label}\n${stripMarkdownForEmbedding(p.content)}`
    );
    const vectors = await embedPassagesBatch(texts, 16, options?.allowRetry ?? false);

    const updateStmt = db.prepare(
      "UPDATE document_chunks SET embedding = ?, embedding_model = ? WHERE id = ?"
    );

    let embeddedCount = 0;
    for (let i = 0; i < pending.length; i++) {
      const vec = vectors[i];
      if (!vec) continue;
      updateStmt.run(float32ToBlob(vec), DEFAULT_EMBEDDING_MODEL, pending[i].id);
      embeddedCount++;
    }

    const statsAfter = getVectorIndexStats(db);
    return {
      embedded: embeddedCount,
      total: statsAfter.totalChunks,
      model: DEFAULT_EMBEDDING_MODEL,
      ready: embeddedCount > 0 || statsAfter.vectorizedChunks > 0,
    };
  };

  if (options?.documentId !== undefined) {
    return run();
  }

  const p = run().finally(() => {
    globalThis.__sotayEmbedSyncPromise = undefined;
  });
  globalThis.__sotayEmbedSyncPromise = p;
  return p;
}

interface JoinedChunkRow {
  chunk_id: number;
  document_id: number;
  section_label: string;
  chunk_index: number;
  chunk_content: string;
  normalized_text: string;
  embedding: unknown;
  embedding_model: string | null;
  code: string;
  title: string;
  category: string;
  issuer: string;
  issued_date: string;
  doc_content: string;
}

interface ScoredChunk {
  row: JoinedChunkRow;
  score: number;
  bm25Score: number;
  cosineSim: number;
  coverage: number;
  matchedTerms: string[];
}

function buildBigrams(tokens: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    out.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return out;
}

function extractBestSentences(chunkText: string, queryTokens: string[], maxSentences = 3): string {
  const rawSentences = chunkText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);

  if (rawSentences.length <= maxSentences) {
    return rawSentences.join(" ");
  }

  const scored = rawSentences.map((s, idx) => {
    const norm = normalizeVietnamese(s);
    let hits = 0;
    for (const tok of queryTokens) {
      if (norm.includes(tok)) hits++;
    }
    return { s, idx, hits };
  });

  scored.sort((a, b) => b.hits - a.hits || a.idx - b.idx);
  const top = scored.slice(0, maxSentences).sort((a, b) => a.idx - b.idx);
  return top.map((item) => item.s).join(" ");
}

function buildFollowups(category: string, query: string): string[] {
  const qNorm = normalizeVietnamese(query);
  if (qNorm.includes("doan phi")) {
    return [
      "Hạn nộp đoàn phí học kỳ 1 là khi nào?",
      "Chi đoàn được giữ lại bao nhiêu phần trăm đoàn phí?",
    ];
  }
  if (qNorm.includes("sinh hoat doan") || qNorm.includes("chuyen")) {
    return [
      "Hồ sơ chuyển sinh hoạt Đoàn gồm những giấy tờ gì?",
      "Thời hạn nộp sổ Đoàn khi mới nhập học là bao lâu?",
    ];
  }
  if (qNorm.includes("thanh nien tien tien") || qNorm.includes("lam theo loi bac")) {
    return [
      "Quy trình đề cử và xét chọn Thanh niên tiên tiến làm theo lời Bác tại ĐH KHTN gồm mấy bước?",
      "Tiêu chuẩn học tập và đạo đức để đạt danh hiệu Thanh niên tiên tiến làm theo lời Bác là gì?",
    ];
  }
  if (qNorm.includes("quyen") || qNorm.includes("nghia vu")) {
    return [
      "Đoàn viên có quyền tham gia bầu cử Ban Chấp hành Chi đoàn không?",
      "Quy định đánh giá xếp loại Đoàn viên cuối năm như thế nào?",
    ];
  }
  if (qNorm.includes("ren luyen") || qNorm.includes("diem")) {
    return [
      "Quy trình chấm điểm rèn luyện đoàn viên gồm mấy bước?",
      "Mức điểm rèn luyện loại Tốt là bao nhiêu?",
    ];
  }
  if (qNorm.includes("quy chuan") || qNorm.includes("truyen thong") || qNorm.includes("content") || qNorm.includes("design")) {
    return [
      "Quy chuẩn đặt tên bài viết Content và ấn phẩm Design Đoàn Khoa CNTT là gì?",
      "Quy chuẩn chụp ảnh (Photo) và dựng video truyền thông cần lưu ý gì?",
    ];
  }
  if (qNorm.includes("to chuc hoat dong") || qNorm.includes("giao ban") || qNorm.includes("ke hoach")) {
    return [
      "Chi đoàn nộp Kế hoạch và Dự trù kinh phí qua email nào và trước bao lâu?",
      "Sau khi tổ chức hoạt động Chi đoàn cần nộp báo cáo trong thời hạn bao nhiêu ngày?",
    ];
  }
  if (qNorm.includes("phat trien dang") || qNorm.includes("dang vien") || qNorm.includes("chuyen dang")) {
    return [
      "Hồ sơ xét giới thiệu Đoàn viên ưu tú phát triển Đảng gồm những biên bản nào?",
      "Mẫu biên bản họp Chi đoàn và Đoàn Khoa xét chuyển Đảng chính thức là gì?",
    ];
  }
  if (category.includes("Đại hội") || qNorm.includes("dai hoi")) {
    return [
      "Hồ sơ Đại hội Chi đoàn phải nộp trước bao nhiêu ngày?",
      "Nhiệm kỳ Ban Chấp hành Chi đoàn kéo dài bao lâu?",
    ];
  }
  return [
    "Xem quy trình thủ tục chuyển sinh hoạt Đoàn mới nhất",
    "Tiêu chuẩn xét chọn Thanh niên tiên tiến làm theo lời Bác tại ĐH KHTN gồm những gì?",
  ];
}

export interface RagResult {
  status: "verified" | "insufficient";
  answer: string;
  citations: CitationItem[];
  followups: string[];
  engine: "deepseek" | "gemini" | "local-hybrid-rag";
  model: string;
  retrievalMode: "hybrid-bm25-vector" | "sparse-bm25";
  embeddingModel: string;
  workflow?: WorkflowGuidePayload | null;
}

export interface ActiveAiConfig {
  provider: "deepseek" | "gemini" | "local-hybrid-rag";
  model: string;
  configured: boolean;
  defaultDeepSeekModel: "deepseek-flash";
  retrievalMode: "hybrid-bm25-vector" | "sparse-bm25";
  embeddingModel: string;
  vectorizedChunks: number;
  totalChunks: number;
}

const DEFAULT_DEEPSEEK_MODEL = "deepseek-flash";
const RRF_K = 20;
const VECTOR_MIN_SIM = 0.78;
const VECTOR_STRONG_SIM = 0.84;

// Đặt system prompt tĩnh ở đầu để tận dụng DeepSeek Context Caching (giảm 90%+ chi phí input token)
const GROUNDED_SYSTEM_PROMPT = `Bạn là Trợ lý AI Sổ tay Đoàn viên thông minh của Đoàn TNCS Hồ Chí Minh Khoa Công nghệ Thông tin, Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM (HCMUS).
Quy tắc bắt buộc:
1. Chỉ được trả lời dựa trên các trích đoạn văn bản chính thức do hệ thống cung cấp.
2. Bắt buộc gắn trích dẫn [1], [2]... ngay sau mỗi thông tin hoặc số liệu quan trọng.
3. Trình bày ngắn gọn, rõ ràng bằng tiếng Việt chuẩn mực học đường. Khi người dùng hỏi về quy trình (phát triển Đảng, chuyển Đảng, tổ chức hoạt động, xét danh hiệu...), hãy trình bày mạch lạc theo từng bước kèm tên mẫu văn bản/biên bản nếu có trong nguồn. Tuyệt đối không bịa đặt số liệu hoặc quy định không có trong nguồn.
4. Nếu nguồn được cung cấp không đề cập đúng nội dung người dùng hỏi, chỉ trả lời duy nhất chuỗi: INSUFFICIENT_DATA`;

export function getActiveAiConfig(db?: SqliteDatabase): ActiveAiConfig {
  const localVecEnabled = isLocalEmbeddingEnabled();
  const vecStats = db
    ? getVectorIndexStats(db)
    : { vectorizedChunks: 0, totalChunks: 0, embeddingModel: DEFAULT_EMBEDDING_MODEL };
  const retrievalMode: "hybrid-bm25-vector" | "sparse-bm25" =
    localVecEnabled && vecStats.vectorizedChunks > 0
      ? "hybrid-bm25-vector"
      : "sparse-bm25";
  const embeddingModelLabel = localVecEnabled
    ? vecStats.embeddingModel
    : "BM25 + HCMUS Domain Search (Vercel Light)";

  const dsKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (dsKey) {
    return {
      provider: "deepseek",
      model: process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_DEEPSEEK_MODEL,
      configured: true,
      defaultDeepSeekModel: DEFAULT_DEEPSEEK_MODEL,
      retrievalMode,
      embeddingModel: embeddingModelLabel,
      vectorizedChunks: localVecEnabled ? vecStats.vectorizedChunks : 0,
      totalChunks: vecStats.totalChunks,
    };
  }
  const gemKey = process.env.GEMINI_API_KEY?.trim();
  if (gemKey) {
    return {
      provider: "gemini",
      model: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
      configured: true,
      defaultDeepSeekModel: DEFAULT_DEEPSEEK_MODEL,
      retrievalMode,
      embeddingModel: embeddingModelLabel,
      vectorizedChunks: localVecEnabled ? vecStats.vectorizedChunks : 0,
      totalChunks: vecStats.totalChunks,
    };
  }
  return {
    provider: "local-hybrid-rag",
    model: "BM25 + Phrase Matching (Offline)",
    configured: false,
    defaultDeepSeekModel: DEFAULT_DEEPSEEK_MODEL,
    retrievalMode,
    embeddingModel: embeddingModelLabel,
    vectorizedChunks: localVecEnabled ? vecStats.vectorizedChunks : 0,
    totalChunks: vecStats.totalChunks,
  };
}

function buildWorkflowSummaryContext(workflow: WorkflowGuidePayload | null | undefined): string {
  if (!workflow) return "";
  const stepsText = workflow.steps
    .map(
      (s) =>
        `Bước ${s.step}: ${s.title} — ${s.description}${
          s.templateCodes?.length ? ` (Mẫu: ${s.templateCodes.join(", ")})` : ""
        }`
    )
    .join("\n");
  const templatesText = workflow.templates
    .map((t) => `- ${t.code}: ${t.title} (${t.file_size})`)
    .join("\n");
  const officersText = workflow.officers
    .map(
      (o) =>
        `- ${o.fullName} (${o.position} · ${o.unit}): ${o.responsibility}${
          o.email ? ` · Email: ${o.email}` : ""
        }${o.office ? ` · Nơi tiếp nhận: ${o.office}` : ""}`
    )
    .join("\n");

  return [
    `\n\n[Hướng dẫn quy trình, mẫu văn bản & cán bộ phụ trách chính thức — ${workflow.title}]:`,
    stepsText,
    templatesText ? `Mẫu đính kèm:\n${templatesText}` : "",
    officersText ? `Cán bộ phụ trách:\n${officersText}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function buildSourcesContext(
  citations: CitationItem[],
  workflow?: WorkflowGuidePayload | null
): string {
  const docsContext = citations
    .map(
      (c) =>
        `[${c.index}] ${c.documentTitle} (${c.documentCode}, ${c.issuer}, ${c.issuedDate}) - ${c.sectionLabel}:\n${c.excerpt.slice(0, 1800)}`
    )
    .join("\n\n");
  return `${docsContext}${buildWorkflowSummaryContext(workflow)}`;
}

async function synthesizeWithDeepSeek(
  query: string,
  citations: CitationItem[],
  workflow?: WorkflowGuidePayload | null
): Promise<{ text: string; model: string } | null> {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_DEEPSEEK_MODEL;
  const baseUrl = (process.env.DEEPSEEK_BASE_URL?.trim() || "https://api.deepseek.com").replace(
    /\/+$/,
    ""
  );

  const userPrompt = `Câu hỏi của Đoàn viên: ${query}\n\nCác nguồn chính thức:\n${buildSourcesContext(
    citations,
    workflow
  )}`;

  try {
    const isOfficialDeepSeek = baseUrl.includes("api.deepseek.com") || model.startsWith("deepseek-");
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        ...(isOfficialDeepSeek ? { thinking: { type: "disabled" } } : {}),
        messages: [
          { role: "system", content: GROUNDED_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.15,
        max_tokens: 1500,
        stream: false,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) {
      console.error("[DeepSeek] HTTP error:", res.status);
      return null;
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) return null;
    return { text, model };
  } catch {
    return null;
  }
}

async function synthesizeWithGemini(
  query: string,
  citations: CitationItem[],
  workflow?: WorkflowGuidePayload | null
): Promise<{ text: string; model: string } | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const prompt = `${GROUNDED_SYSTEM_PROMPT}

Câu hỏi của Đoàn viên: ${query}

Các nguồn chính thức:
${buildSourcesContext(citations, workflow)}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.15, maxOutputTokens: 650 },
        }),
        signal: AbortSignal.timeout(12000),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) return null;
    return { text, model };
  } catch {
    return null;
  }
}

export async function answerWithRag(
  db: SqliteDatabase,
  query: string
): Promise<RagResult> {
  const localVecEnabled = isLocalEmbeddingEnabled();

  if (localVecEnabled) {
    // Tự phục hồi: vectorize các chunk đã duyệt còn thiếu embedding (chỉ chạy 1 lần khi cần)
    const pendingCheck = db
      .prepare(
        `SELECT COUNT(*) AS cnt
         FROM document_chunks dc
         INNER JOIN documents d ON d.id = dc.document_id
         WHERE d.status = 'approved' AND d.rag_indexed = 1
           AND (dc.embedding IS NULL OR dc.embedding_model != ?)`
      )
      .get(DEFAULT_EMBEDDING_MODEL) as { cnt: number } | undefined;

    if ((pendingCheck?.cnt ?? 0) > 0) {
      await embedPendingChunks(db);
    }
  }

  const rows = plainAll<JoinedChunkRow>(
    db
      .prepare(
        `SELECT
          dc.id AS chunk_id,
          dc.document_id,
          dc.section_label,
          dc.chunk_index,
          dc.content AS chunk_content,
          dc.normalized_text,
          dc.embedding,
          dc.embedding_model,
          d.code,
          d.title,
          d.category,
          d.issuer,
          d.issued_date,
          d.content AS doc_content
        FROM document_chunks dc
        INNER JOIN documents d ON d.id = dc.document_id
        WHERE d.status = 'approved' AND d.rag_indexed = 1`
      )
      .all()
  );

  const queryNormRaw = normalizeVietnamese(query);
  const queryNorm = expandDomainQuery(queryNormRaw);
  const queryTokens = Array.from(new Set(tokenizeMeaningful(queryNorm)));
  const queryBigrams = buildBigrams(queryNorm.split(" ").filter(Boolean));
  const aiCfg = getActiveAiConfig(db);

  if (rows.length === 0 || (!queryNorm && queryTokens.length === 0)) {
    return {
      status: "insufficient",
      answer:
        "Tôi không tìm thấy văn bản quy định phù hợp với câu hỏi của bạn trong kho dữ liệu chính thức hiện tại. Bạn vui lòng gửi câu hỏi này đến Hộp thư thắc mắc để Ban Chấp hành Đoàn Khoa xác minh và giải đáp trực tiếp nhé.",
      citations: [],
      followups: [
        "Quyền và nghĩa vụ cơ bản của Đoàn viên là gì?",
        "Mức đóng đoàn phí hàng tháng của sinh viên là bao nhiêu?",
      ],
      engine: "local-hybrid-rag",
      model: aiCfg.model,
      retrievalMode: aiCfg.retrievalMode,
      embeddingModel: DEFAULT_EMBEDDING_MODEL,
    };
  }

  // Nhánh 1: Sparse BM25 + Bigram Phrase Matching
  const N = rows.length;
  const df = new Map<string, number>();
  for (const tok of queryTokens) {
    let count = 0;
    for (const r of rows) {
      if (r.normalized_text.includes(tok)) count++;
    }
    df.set(tok, count);
  }

  const avgLen =
    rows.reduce((acc, r) => acc + r.normalized_text.split(" ").length, 0) / N || 80;

  const bm25Results: Array<{
    row: JoinedChunkRow;
    bm25Score: number;
    coverage: number;
    matchedTerms: string[];
  }> = [];

  for (const r of rows) {
    const words = r.normalized_text.split(" ");
    const docLen = words.length;
    const tfMap = new Map<string, number>();
    for (const w of words) {
      tfMap.set(w, (tfMap.get(w) ?? 0) + 1);
    }

    let bm25 = 0;
    const matchedTerms: string[] = [];
    const k1 = 1.4;
    const b = 0.65;

    for (const tok of queryTokens) {
      const nq = df.get(tok) ?? 0;
      if (nq === 0) continue;
      const tf = tfMap.get(tok) ?? 0;
      const substringMatch = tf === 0 && r.normalized_text.includes(tok) ? 0.6 : 0;
      const effTf = tf + substringMatch;
      if (effTf > 0) {
        matchedTerms.push(tok);
        const idf = Math.log(1 + (N - nq + 0.5) / (nq + 0.5));
        const denom = effTf + k1 * (1 - b + b * (docLen / avgLen));
        bm25 += idf * ((effTf * (k1 + 1)) / denom);
      }
    }

    let phraseBoost = 0;
    for (const bg of queryBigrams) {
      if (r.normalized_text.includes(bg)) {
        phraseBoost += 1.6;
      }
    }

    const coverage = queryTokens.length > 0 ? matchedTerms.length / queryTokens.length : 0;
    const bm25Score = bm25 + phraseBoost + coverage * 2.5;

    if (matchedTerms.length > 0) {
      bm25Results.push({
        row: r,
        bm25Score,
        coverage,
        matchedTerms,
      });
    }
  }

  bm25Results.sort((a, b) => b.bm25Score - a.bm25Score);
  const bm25ById = new Map<
    number,
    { rank: number; bm25Score: number; coverage: number; matchedTerms: string[] }
  >();
  bm25Results.forEach((item, idx) => {
    bm25ById.set(item.row.chunk_id, {
      rank: idx + 1,
      bm25Score: item.bm25Score,
      coverage: item.coverage,
      matchedTerms: item.matchedTerms,
    });
  });

  // Nhánh 2: Dense Vector Embedding (chỉ chạy khi bật Local Embedding, tắt trên Vercel để tối ưu serverless)
  const queryVec = localVecEnabled ? await embedQuery(query) : null;
  const vecRanked: Array<{ row: JoinedChunkRow; cosineSim: number }> = [];
  let hasDenseVectors = false;

  if (queryVec) {
    for (const r of rows) {
      if (r.embedding_model !== DEFAULT_EMBEDDING_MODEL) continue;
      const chunkVec = blobToFloat32(r.embedding);
      if (!chunkVec) continue;
      hasDenseVectors = true;
      const cosineSim = cosineSimilarityNormalized(queryVec, chunkVec);
      vecRanked.push({ row: r, cosineSim });
    }
    vecRanked.sort((a, b) => b.cosineSim - a.cosineSim);
  }

  const vecById = new Map<number, { rank: number; cosineSim: number }>();
  vecRanked.forEach((item, idx) => {
    vecById.set(item.row.chunk_id, { rank: idx + 1, cosineSim: item.cosineSim });
  });

  const retrievalMode: "hybrid-bm25-vector" | "sparse-bm25" =
    queryVec && hasDenseVectors ? "hybrid-bm25-vector" : "sparse-bm25";

  // Hợp nhất xếp hạng bằng Reciprocal Rank Fusion (RRF)
  const scored: ScoredChunk[] = [];
  for (const r of rows) {
    const bm = bm25ById.get(r.chunk_id);
    const vc = vecById.get(r.chunk_id);
    const vecValid = Boolean(vc && vc.cosineSim >= VECTOR_MIN_SIM);

    if (!bm && !vecValid) continue;

    let rrfScore = 0;
    if (bm) {
      rrfScore += 0.58 / (RRF_K + bm.rank);
    }
    if (vc && vecValid) {
      rrfScore += 0.42 / (RRF_K + vc.rank);
    }
    if (bm && vc && vecValid) {
      rrfScore += 0.003;
    }

    scored.push({
      row: r,
      score: rrfScore,
      bm25Score: bm?.bm25Score ?? 0,
      cosineSim: vc?.cosineSim ?? 0,
      coverage: bm?.coverage ?? 0,
      matchedTerms: bm?.matchedTerms ?? [],
    });
  }

  scored.sort((a, b) => b.score - a.score || b.cosineSim - a.cosineSim || b.bm25Score - a.bm25Score);

  // Kiểm tra khái niệm chính sách đặc thù (ví dụ "miễn giảm" đoàn phí / "hoàn cảnh khó khăn")
  const askedConcepts = SPECIFIC_POLICY_CONCEPTS.filter((aliases) =>
    aliases.some((alias) => queryNorm.includes(alias))
  );

  const topCandidates = scored.slice(0, 6);
  const topNormText = topCandidates.map((s) => s.row.normalized_text).join(" ");

  const missingSpecificConcept = askedConcepts.some(
    (aliases) => !aliases.some((alias) => topNormText.includes(alias))
  );

  const bestBm25 = bm25Results[0];
  const bestCosine = vecRanked[0]?.cosineSim ?? 0;

  const bm25Strong = Boolean(
    bestBm25 &&
      (bestBm25.coverage >= 0.34 || bestBm25.bm25Score >= 3.2) &&
      bestBm25.matchedTerms.length >= Math.min(2, queryTokens.length)
  );
  const vectorStrong = retrievalMode === "hybrid-bm25-vector" && bestCosine >= VECTOR_STRONG_SIM;

  const best = scored[0];
  const isInsufficient = !best || missingSpecificConcept || (!bm25Strong && !vectorStrong);

  if (isInsufficient) {
    return {
      status: "insufficient",
      answer:
        "Tôi không tìm thấy văn bản quy định cụ thể cho nội dung bạn vừa hỏi trong kho dữ liệu chính thức hiện tại. Bạn vui lòng gửi câu hỏi này đến Hộp thư thắc mắc để Ban Chấp hành Đoàn Khoa và Đoàn Trường giải đáp trực tiếp nhé.",
      citations: [],
      followups: buildFollowups("", query),
      engine: "local-hybrid-rag",
      model: aiCfg.model,
      retrievalMode,
      embeddingModel: DEFAULT_EMBEDDING_MODEL,
    };
  }

  // Gom tối đa 4 chunk: bảo đảm giữ lại chunk top-1 RRF, top-1 BM25 (nếu mạnh) và top-1 Vector (nếu >= 0.80)
  const selected: ScoredChunk[] = [];
  const seenKey = new Set<string>();
  const tryPush = (cand: ScoredChunk | undefined) => {
    if (!cand) return;
    const key = `${cand.row.document_id}:${cand.row.chunk_index}`;
    if (seenKey.has(key)) return;
    seenKey.add(key);
    selected.push(cand);
  };

  tryPush(scored[0]);
  if (bm25Strong && bestBm25) {
    tryPush(scored.find((s) => s.row.chunk_id === bestBm25.row.chunk_id));
  }
  if (retrievalMode === "hybrid-bm25-vector" && bestCosine >= 0.8 && vecRanked[0]) {
    tryPush(scored.find((s) => s.row.chunk_id === vecRanked[0].row.chunk_id));
  }

  for (const cand of scored) {
    if (selected.length >= 4) break;
    if (cand.score < best.score * 0.4 && selected.length >= 2) continue;
    tryPush(cand);
  }

  const citations: CitationItem[] = selected.map((item, idx) => ({
    index: idx + 1,
    documentId: item.row.document_id,
    documentCode: item.row.code,
    documentTitle: item.row.title,
    issuer: item.row.issuer,
    issuedDate: item.row.issued_date,
    sectionLabel: item.row.section_label,
    excerpt: item.row.chunk_content,
    fullContent: item.row.doc_content,
  }));

  const workflow = matchWorkflowForQuery(
    db,
    query,
    citations.map((c) => c.documentCode)
  );

  // Ưu tiên 1: DeepSeek API (mặc định deepseek-flash — rẻ nhất + context caching)
  const dsResult = await synthesizeWithDeepSeek(query, citations, workflow);
  if (dsResult) {
    if (dsResult.text.includes("INSUFFICIENT_DATA")) {
      return {
        status: "insufficient",
        answer:
          "Tôi không tìm thấy văn bản quy định cụ thể cho nội dung bạn vừa hỏi trong kho dữ liệu chính thức hiện tại. Bạn vui lòng gửi câu hỏi này đến Hộp thư thắc mắc để Ban Chấp hành Đoàn Khoa giải đáp trực tiếp nhé.",
        citations: [],
        followups: buildFollowups(selected[0].row.category, query),
        engine: "deepseek",
        model: dsResult.model,
        retrievalMode,
        embeddingModel: DEFAULT_EMBEDDING_MODEL,
        workflow: null,
      };
    }
    return {
      status: "verified",
      answer: dsResult.text,
      citations,
      followups: buildFollowups(selected[0].row.category, query),
      engine: "deepseek",
      model: dsResult.model,
      retrievalMode,
      embeddingModel: DEFAULT_EMBEDDING_MODEL,
      workflow,
    };
  }

  // Ưu tiên 2: Gemini API (nếu có GEMINI_API_KEY)
  const geminiResult = await synthesizeWithGemini(query, citations, workflow);
  if (geminiResult) {
    if (geminiResult.text.includes("INSUFFICIENT_DATA")) {
      return {
        status: "insufficient",
        answer:
          "Tôi không tìm thấy văn bản quy định cụ thể cho nội dung bạn vừa hỏi trong kho dữ liệu chính thức hiện tại. Bạn vui lòng gửi câu hỏi này đến Hộp thư thắc mắc để Ban Chấp hành Đoàn Khoa giải đáp trực tiếp nhé.",
        citations: [],
        followups: buildFollowups(selected[0].row.category, query),
        engine: "gemini",
        model: geminiResult.model,
        retrievalMode,
        embeddingModel: DEFAULT_EMBEDDING_MODEL,
        workflow: null,
      };
    }
    return {
      status: "verified",
      answer: geminiResult.text,
      citations,
      followups: buildFollowups(selected[0].row.category, query),
      engine: "gemini",
      model: geminiResult.model,
      retrievalMode,
      embeddingModel: DEFAULT_EMBEDDING_MODEL,
      workflow,
    };
  }

  // Ưu tiên 3: Bộ tổng hợp câu trả lời local tiếng Việt có trích dẫn [1], [2]...
  const bullets = citations.map((c) => {
    const summary = extractBestSentences(c.excerpt, queryTokens, 3);
    return `• **${c.sectionLabel}** (${c.documentCode}): ${summary} [${c.index}]`;
  });

  const leadDoc = citations[0];
  const answer = [
    `Căn cứ theo **${leadDoc.documentTitle}** (${leadDoc.documentCode}, ${leadDoc.issuer}) và các văn bản liên quan đã kiểm duyệt [1]:`,
    "",
    ...bullets,
  ].join("\n");

  return {
    status: "verified",
    answer,
    citations,
    followups: buildFollowups(selected[0].row.category, query),
    engine: "local-hybrid-rag",
    model: "BM25 + Vector RRF (Offline)",
    retrievalMode,
    embeddingModel: DEFAULT_EMBEDDING_MODEL,
    workflow,
  };
}
