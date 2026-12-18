"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import type {
  AuditLogRecord,
  DocumentStatus,
  HandbookDocument,
  TicketRecord,
  TicketStatus,
} from "@/lib/types";

interface ExecutiveMember {
  stt: number;
  fullName: string;
  currentRole: string;
  projectRole: string;
}

const DOC_CATEGORIES = [
  "Điều lệ và hướng dẫn thực hiện Điều lệ Đoàn",
  "Nghiệp vụ công tác Đoàn",
  "Đoàn phí và quản lý Đoàn viên",
  "Danh hiệu và khen thưởng",
  "Biểu mẫu và hồ sơ",
  "Văn bản hướng dẫn",
];

function docBadge(status: DocumentStatus) {
  if (status === "approved") {
    return (
      <span className="px-2 py-0.5 rounded-full bg-success-soft text-success font-label text-label-sm">
        Đã duyệt
      </span>
    );
  }
  if (status === "pending") {
    return (
      <span className="px-2 py-0.5 rounded-full bg-warning-soft text-warning font-label text-label-sm">
        Đang duyệt
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-full bg-surface-2 text-ink-2 font-label text-label-sm">
      Bản nháp
    </span>
  );
}

export default function AdminPage() {
  const { user, authenticated, stats, quickLogin, openAuthModal, refreshStats } = useAuth();

  const [tab, setTab] = useState<"documents" | "tickets" | "board">("documents");
  const [documents, setDocuments] = useState<HandbookDocument[]>([]);
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [executiveBoard, setExecutiveBoard] = useState<ExecutiveMember[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal tạo/sửa văn bản
  const [docEditorOpen, setDocEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<HandbookDocument | null>(null);
  const [docCode, setDocCode] = useState("");
  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] = useState(DOC_CATEGORIES[5]);
  const [docIssuer, setDocIssuer] = useState("Ban Thường vụ Đoàn Khoa CNTT");
  const [docSummary, setDocSummary] = useState("");
  const [docContent, setDocContent] = useState("");
  const [docStatus, setDocStatus] = useState<DocumentStatus>("approved");
  const [savingDoc, setSavingDoc] = useState(false);

  // Modal phản hồi ticket
  const [replyTicket, setReplyTicket] = useState<TicketRecord | null>(null);
  const [ticketStatus, setTicketStatus] = useState<TicketStatus>("Đã phản hồi");
  const [ticketReply, setTicketReply] = useState("");
  const [promoteFaq, setPromoteFaq] = useState(false);
  const [savingTicket, setSavingTicket] = useState(false);

  // Đồng bộ knowledge-base
  const [syncingKb, setSyncingKb] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const isAdmin = authenticated && user.role === "admin";

  const loadOverview = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          documents: HandbookDocument[];
          tickets: TicketRecord[];
          auditLogs: AuditLogRecord[];
          executiveBoard: ExecutiveMember[];
        };
        setDocuments(data.documents);
        setTickets(data.tickets);
        setAuditLogs(data.auditLogs);
        setExecutiveBoard(data.executiveBoard);
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const openNewDoc = () => {
    setEditingDoc(null);
    setDocCode("");
    setDocTitle("");
    setDocCategory(DOC_CATEGORIES[5]);
    setDocIssuer("Ban Thường vụ Đoàn Khoa CNTT");
    setDocSummary("");
    setDocContent("");
    setDocStatus("approved");
    setDocEditorOpen(true);
  };

  const openEditDoc = (d: HandbookDocument) => {
    setEditingDoc(d);
    setDocCode(d.code);
    setDocTitle(d.title);
    setDocCategory(d.category);
    setDocIssuer(d.issuer);
    setDocSummary(d.summary);
    setDocContent(d.content);
    setDocStatus(d.status);
    setDocEditorOpen(true);
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDoc(true);
    try {
      if (editingDoc) {
        await fetch(`/api/documents/${editingDoc.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: docCode,
            title: docTitle,
            category: docCategory,
            issuer: docIssuer,
            summary: docSummary,
            content: docContent,
            status: docStatus,
          }),
        });
      } else {
        await fetch("/api/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: docCode,
            title: docTitle,
            category: docCategory,
            issuer: docIssuer,
            summary: docSummary,
            content: docContent,
            status: docStatus,
          }),
        });
      }
      setDocEditorOpen(false);
      await loadOverview();
      void refreshStats();
    } finally {
      setSavingDoc(false);
    }
  };

  const handleApproveAndSync = async (docId: number) => {
    const res = await fetch(`/api/documents/${docId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "approve_and_sync" }),
    });
    if (res.ok) {
      await loadOverview();
      void refreshStats();
    }
  };

  const handleSyncKnowledgeBase = async () => {
    setSyncingKb(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/admin/sync-kb", { method: "POST" });
      if (res.ok) {
        const data = (await res.json()) as {
          result: {
            exists: boolean;
            added: number;
            updated: number;
            unchanged: number;
            skipped: number;
            syncedFiles: string[];
          };
          vectorStats?: {
            embedded: number;
            total: number;
            model: string;
            ready: boolean;
          };
        };
        if (!data.result.exists) {
          setSyncMessage("Không tìm thấy thư mục knowledge-base ở cấp cha dự án.");
        } else {
          const isVercelLight = data.vectorStats?.model === "bm25-vercel-light";
          const modelShort = data.vectorStats?.model.split("/").pop() ?? "multilingual-e5-small";
          const vecPart = data.vectorStats
            ? isVercelLight
              ? `, đã đồng bộ ${data.vectorStats.total} phân đoạn chỉ mục BM25 (chế độ Vercel Light)`
              : `, vectorize ${data.vectorStats.embedded}/${data.vectorStats.total} phân đoạn bằng ${modelShort}`
            : "";
          setSyncMessage(
            `Đồng bộ thành công ${data.result.syncedFiles.length} tài liệu (thêm ${data.result.added}, cập nhật ${data.result.updated})${vecPart}, tự động bỏ qua ${data.result.skipped} file PII/nhị phân.`
          );
        }
        await loadOverview();
        void refreshStats();
      } else {
        setSyncMessage("Không thể đồng bộ knowledge-base. Vui lòng thử lại.");
      }
    } finally {
      setSyncingKb(false);
    }
  };

  const handleSaveTicketReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTicket) return;
    setSavingTicket(true);
    try {
      const res = await fetch(`/api/tickets/${replyTicket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: ticketStatus,
          admin_reply: ticketReply,
          promoteToKnowledge: promoteFaq,
        }),
      });
      if (res.ok) {
        setReplyTicket(null);
        await loadOverview();
        void refreshStats();
      }
    } finally {
      setSavingTicket(false);
    }
  };

  if (!isAdmin) {
    return (
      <AppShell title="Bảng điều khiển quản trị" badgeText="RBAC Admin">
        <div className="rounded-lg border border-line bg-surface p-gutter-xl max-w-xl mx-auto text-center flex flex-col items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]">admin_panel_settings</span>
          </div>
          <h1 className="font-headline text-headline-md text-ink">
            Khu vực dành riêng cho Ban Điều hành Công trình thanh niên
          </h1>
          <p className="font-body text-body-md text-ink-2">
            Bạn cần đăng nhập bằng tài khoản Quản trị viên (Trưởng ban Điều hành) để kiểm duyệt văn bản, đồng bộ tri thức RAG và phản hồi Hộp thư sinh viên.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => void quickLogin("kien.luong@fit.hcmus.edu.vn", "admin2026")}
              className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-lg text-on-primary hover:bg-youth-blue"
            >
              <span className="material-symbols-outlined text-[18px]">verified_user</span>
              <span>Đăng nhập demo: Lương Trung Kiên (Trưởng ban)</span>
            </button>
            <button
              type="button"
              onClick={openAuthModal}
              className="rounded border border-line bg-surface px-4 py-2.5 font-label text-label-lg text-ink hover:bg-surface-2"
            >
              Mở hộp thoại đăng nhập
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Bảng điều khiển quản trị"
      subtitle={`Ban Điều hành CTTN · ${user.full_name} (${user.position_title})`}
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSyncKnowledgeBase()}
            disabled={syncingKb}
            className="inline-flex items-center gap-1.5 rounded border border-line bg-surface px-3 py-1.5 font-label text-label-md text-ink hover:bg-surface-2 disabled:opacity-60"
          >
            <span className={`material-symbols-outlined text-[18px] ${syncingKb ? "animate-spin" : ""}`}>
              sync
            </span>
            <span className="hidden md:inline">
              {syncingKb ? "Đang đồng bộ & vectorize..." : "Đồng bộ & Vectorize KB"}
            </span>
          </button>
          <button
            type="button"
            onClick={openNewDoc}
            className="inline-flex items-center gap-1.5 rounded bg-primary px-3 py-1.5 font-label text-label-md text-on-primary hover:bg-youth-blue"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span className="hidden sm:inline">Thêm văn bản</span>
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-gutter-xl">
        {/* 4 Stat Tiles */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          <div className="bg-surface border border-line rounded-md p-gutter-md flex flex-col gap-1">
            <span className="font-label text-label-md text-ink-2">Tài liệu chính thức</span>
            <div className="flex items-baseline justify-between">
              <span className="font-headline text-headline-lg text-ink font-mono tabular-nums">
                {stats.approvedDocuments}
              </span>
              <span className="font-mono text-mono-sm text-warning">
                +{stats.pendingDocuments} chờ duyệt
              </span>
            </div>
            <span className="font-body text-body-sm text-ink-2">
              tổng {stats.totalDocuments} văn bản trong hệ thống
            </span>
          </div>

          <div className="bg-surface border border-line rounded-md p-gutter-md flex flex-col gap-1">
            <span className="font-label text-label-md text-ink-2">Câu hỏi AI đã trả lời</span>
            <div className="flex items-baseline justify-between">
              <span className="font-headline text-headline-lg text-ink font-mono tabular-nums">
                {stats.answeredQuestions}
              </span>
              <span className="font-mono text-mono-sm text-success">
                {stats.citationAccuracy}%
              </span>
            </div>
            <span className="font-body text-body-sm text-ink-2">
              tỷ lệ trích dẫn nguồn hợp lệ
            </span>
          </div>

          <div className="bg-surface border border-line rounded-md p-gutter-md flex flex-col gap-1">
            <span className="font-label text-label-md text-ink-2">Chi đoàn hoạt động</span>
            <div className="flex items-baseline justify-between">
              <span className="font-headline text-headline-lg text-ink font-mono tabular-nums">
                {stats.activeBranches}
              </span>
              <span className="font-mono text-mono-sm text-primary">100%</span>
            </div>
            <span className="font-body text-body-sm text-ink-2">
              trên tổng số 18 chi đoàn đồng bộ
            </span>
          </div>

          <div className="bg-surface border border-line rounded-md p-gutter-md flex flex-col gap-1">
            <span className="font-label text-label-md text-ink-2">Chỉ số hài lòng</span>
            <div className="flex items-baseline justify-between">
              <span className="font-headline text-headline-lg text-ink font-mono tabular-nums">
                {stats.satisfactionRate}%
              </span>
              <span className="font-mono text-mono-sm text-success">
                {stats.openTickets} phiếu chờ
              </span>
            </div>
            <span className="font-body text-body-sm text-ink-2">
              dựa trên phản hồi trực tiếp của sinh viên
            </span>
          </div>
        </section>

        {/* 4 Management Quick Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
          <button
            type="button"
            onClick={() => setTab("documents")}
            className={`text-left bg-surface border rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md transition-colors ${
              tab === "documents" ? "border-primary ring-2 ring-primary/10" : "border-line hover:border-primary"
            }`}
          >
            <div className="flex flex-col gap-1.5">
              <span className="w-8 h-8 rounded bg-primary-soft text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">gavel</span>
              </span>
              <h2 className="font-title text-title-md text-ink">Kiểm duyệt &amp; Đồng bộ RAG</h2>
              <p className="font-body text-body-sm text-ink-2">
                Quản lý toàn bộ văn bản Đoàn và chỉ mục AI ({documents.length} văn bản).
              </p>
            </div>
            <span className="font-label text-label-md text-primary">Quản lý tài liệu →</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("tickets")}
            className={`text-left bg-surface border rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md transition-colors ${
              tab === "tickets" ? "border-primary ring-2 ring-primary/10" : "border-line hover:border-primary"
            }`}
          >
            <div className="flex flex-col gap-1.5">
              <span className="w-8 h-8 rounded bg-primary-soft text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">mark_email_unread</span>
              </span>
              <h2 className="font-title text-title-md text-ink">Hộp thư sinh viên</h2>
              <p className="font-body text-body-sm text-ink-2">
                Câu hỏi chờ phản hồi từ đoàn viên ({stats.openTickets} phiếu chưa đóng).
              </p>
            </div>
            <span className="font-label text-label-md text-primary">Phản hồi ngay →</span>
          </button>

          <button
            type="button"
            onClick={openNewDoc}
            className="text-left bg-surface border border-line rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md hover:border-primary transition-colors"
          >
            <div className="flex flex-col gap-1.5">
              <span className="w-8 h-8 rounded bg-primary-soft text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">post_add</span>
              </span>
              <h2 className="font-title text-title-md text-ink">Thêm văn bản mới</h2>
              <p className="font-body text-body-sm text-ink-2">
                Cập nhật hướng dẫn, thông báo mới và nạp ngay vào Trợ lý AI.
              </p>
            </div>
            <span className="font-label text-label-md text-primary">Soạn văn bản →</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("board")}
            className={`text-left bg-surface border rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md transition-colors ${
              tab === "board" ? "border-primary ring-2 ring-primary/10" : "border-line hover:border-primary"
            }`}
          >
            <div className="flex flex-col gap-1.5">
              <span className="w-8 h-8 rounded bg-primary-soft text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">groups</span>
              </span>
              <h2 className="font-title text-title-md text-ink">Ban Điều hành &amp; Nhật ký</h2>
              <p className="font-body text-body-sm text-ink-2">
                Danh sách Ban Điều hành theo Đề án và lịch sử kiểm duyệt hệ thống.
              </p>
            </div>
            <span className="font-label text-label-md text-primary">Xem chi tiết →</span>
          </button>
        </section>

        {/* Tab 1: Documents & RAG Moderation */}
        {tab === "documents" && (
          <section className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-ink">
                  Văn bản pháp quy và kiểm duyệt RAG
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-surface-2 text-ink-2 font-mono text-mono-sm">
                  {documents.length} văn bản
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleSyncKnowledgeBase()}
                  disabled={syncingKb}
                  className="inline-flex items-center gap-1.5 rounded border border-line bg-surface px-3 py-1.5 font-label text-label-md text-primary hover:bg-primary-soft/50 disabled:opacity-60"
                >
                  <span className={`material-symbols-outlined text-[16px] ${syncingKb ? "animate-spin" : ""}`}>
                    sync
                  </span>
                  <span>{syncingKb ? "Đang đồng bộ & vectorize..." : "Đồng bộ & Vectorize KB"}</span>
                </button>
                <button
                  type="button"
                  onClick={openNewDoc}
                  className="rounded border border-line bg-surface px-3 py-1.5 font-label text-label-md text-ink hover:bg-surface-2"
                >
                  + Thêm văn bản
                </button>
              </div>
            </div>

            {syncMessage && (
              <div className="rounded-md border border-primary/30 bg-primary-soft/60 px-4 py-2.5 font-body text-body-sm text-ink flex items-center justify-between gap-2">
                <span>{syncMessage}</span>
                <button
                  type="button"
                  onClick={() => setSyncMessage(null)}
                  className="text-ink-2 hover:text-ink font-label text-label-sm"
                >
                  Đóng
                </button>
              </div>
            )}

            {loading ? (
              <div className="bg-surface border border-line rounded-md p-gutter-lg text-ink-2 font-body text-body-md">
                Đang tải dữ liệu...
              </div>
            ) : (
              <div className="bg-surface border border-line rounded-md divide-y divide-line">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-gutter-md flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-start gap-gutter-sm min-w-0">
                      <span className="w-9 h-9 rounded bg-surface-2 text-primary flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]">
                          {doc.status === "approved"
                            ? "description"
                            : doc.status === "pending"
                              ? "pending_actions"
                              : "edit_document"}
                        </span>
                      </span>
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-title text-title-md text-ink">{doc.title}</span>
                          {docBadge(doc.status)}
                          {doc.rag_indexed === 1 && (
                            <span className="px-2 py-0.5 rounded bg-primary-soft text-primary font-mono text-mono-sm">
                              RAG Synced
                            </span>
                          )}
                        </div>
                        <p className="font-body text-body-sm text-ink-2">
                          <span className="font-mono text-mono-sm">{doc.code}</span> · {doc.issuer} ·{" "}
                          <span className="font-mono text-mono-sm">{doc.issued_date}</span> ·{" "}
                          {doc.file_size} · {doc.download_count} lượt tải
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditDoc(doc)}
                        className="px-3 py-1.5 rounded border border-line bg-surface hover:bg-surface-2 font-label text-label-md text-ink"
                      >
                        Chỉnh sửa
                      </button>
                      {doc.status !== "approved" ? (
                        <button
                          type="button"
                          onClick={() => void handleApproveAndSync(doc.id)}
                          className="px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-youth-blue font-label text-label-md transition-colors"
                        >
                          Duyệt &amp; Đồng bộ RAG
                        </button>
                      ) : (
                        <span className="font-label text-label-md text-success px-2">
                          Hiệu lực
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Student Tickets Moderation */}
        {tab === "tickets" && (
          <section className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-ink">
              Xử lý Hộp thư thắc mắc sinh viên
            </h2>
            <div className="bg-surface border border-line rounded-md divide-y divide-line">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="p-gutter-md flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-mono-sm text-primary font-semibold">
                        {t.code}
                      </span>
                      <span className="font-title text-title-md text-ink">{t.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                          t.status === "Đã phản hồi"
                            ? "bg-success-soft text-success"
                            : t.status === "Đang xử lý"
                              ? "bg-warning-soft text-warning"
                              : "bg-surface-2 text-ink"
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-ink-2">
                      {t.sender_name} ({t.sender_branch}) · {t.category} · {t.created_at}
                    </p>
                    <p className="font-body text-body-sm text-ink line-clamp-2">{t.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTicket(t);
                      setTicketStatus(t.status === "Chờ tiếp nhận" ? "Đã phản hồi" : t.status);
                      setTicketReply(t.admin_reply ?? "");
                      setPromoteFaq(false);
                    }}
                    className="self-start md:self-center shrink-0 rounded bg-primary px-3.5 py-2 font-label text-label-md text-on-primary hover:bg-youth-blue"
                  >
                    {t.admin_reply ? "Cập nhật phản hồi" : "Phản hồi phiếu"}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tab 3: Executive Board & Audit Log */}
        {tab === "board" && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">
            <div className="bg-surface border border-line rounded-md p-gutter-md flex flex-col gap-3">
              <h2 className="font-title text-title-lg text-ink">
                Ban Điều hành Công trình thanh niên (Đề án 2026 - 2027)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line font-label text-label-sm text-ink-2">
                      <th className="py-2 pr-2">STT</th>
                      <th className="py-2 pr-2">Họ và tên</th>
                      <th className="py-2 pr-2">Chức vụ</th>
                      <th className="py-2">Vai trò đề án</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line font-body text-body-sm text-ink">
                    {executiveBoard.map((m) => (
                      <tr key={m.stt}>
                        <td className="py-2 pr-2 font-mono">{m.stt}</td>
                        <td className="py-2 pr-2 font-medium">{m.fullName}</td>
                        <td className="py-2 pr-2 text-ink-2">{m.currentRole}</td>
                        <td className="py-2">
                          <span className="px-2 py-0.5 rounded-full bg-primary-soft text-primary font-label text-label-sm">
                            {m.projectRole}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-surface border border-line rounded-md p-gutter-md flex flex-col gap-3">
              <h2 className="font-title text-title-lg text-ink">
                Nhật ký kiểm duyệt &amp; thao tác gần đây
              </h2>
              <div className="divide-y divide-line">
                {auditLogs.map((log) => (
                  <div key={log.id} className="py-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-title text-title-md text-ink">{log.action}</div>
                      <div className="font-body text-body-sm text-ink-2 truncate">
                        {log.actor_name} · {log.target_label}
                      </div>
                    </div>
                    <span className="font-mono text-mono-sm text-ink-2 shrink-0">
                      {log.created_at}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Modal Tạo / Sửa văn bản */}
      {docEditorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-lg border border-line bg-surface shadow-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-line px-gutter-lg py-gutter-md bg-surface-2/60">
              <h3 className="font-title text-title-lg text-ink">
                {editingDoc ? `Chỉnh sửa văn bản (${editingDoc.code})` : "Thêm văn bản mới vào Kho tri thức"}
              </h3>
              <button
                type="button"
                onClick={() => setDocEditorOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded text-ink-2 hover:bg-surface-2"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form
              onSubmit={(e) => void handleSaveDoc(e)}
              className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-label text-label-sm text-ink">Số hiệu</label>
                  <input
                    type="text"
                    required
                    value={docCode}
                    onChange={(e) => setDocCode(e.target.value)}
                    placeholder="VD: 45-HD/ĐCNT"
                    className="w-full rounded border border-line bg-surface px-3 py-2 font-mono text-mono-md text-ink"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-label text-label-sm text-ink">Trạng thái</label>
                  <select
                    value={docStatus}
                    onChange={(e) => setDocStatus(e.target.value as DocumentStatus)}
                    className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-md text-ink"
                  >
                    <option value="approved">Đã duyệt &amp; Đồng bộ RAG</option>
                    <option value="pending">Chờ duyệt</option>
                    <option value="draft">Bản nháp</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm text-ink">Tiêu đề văn bản</label>
                <input
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-md text-ink"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-label text-label-sm text-ink">Danh mục</label>
                  <select
                    value={docCategory}
                    onChange={(e) => setDocCategory(e.target.value)}
                    className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-sm text-ink"
                  >
                    {DOC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-label text-label-sm text-ink">Cơ quan ban hành</label>
                  <input
                    type="text"
                    value={docIssuer}
                    onChange={(e) => setDocIssuer(e.target.value)}
                    className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-sm text-ink"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm text-ink">Tóm tắt ngắn</label>
                <input
                  type="text"
                  value={docSummary}
                  onChange={(e) => setDocSummary(e.target.value)}
                  className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm text-ink">
                  Nội dung toàn văn (tự động tách phân đoạn cho AI RAG)
                </label>
                <textarea
                  rows={6}
                  required
                  value={docContent}
                  onChange={(e) => setDocContent(e.target.value)}
                  placeholder="Phần I: ... &#10;Điều 1: ..."
                  className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-sm text-ink"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDocEditorOpen(false)}
                  className="rounded border border-line bg-surface px-4 py-2 font-label text-label-md text-ink"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingDoc}
                  className="rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-youth-blue disabled:opacity-60"
                >
                  {savingDoc ? "Đang lưu..." : "Lưu văn bản"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Phản hồi phiếu thắc mắc */}
      {replyTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-lg border border-line bg-surface shadow-lg overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-gutter-lg py-gutter-md bg-surface-2/60">
              <div>
                <span className="font-mono text-mono-sm text-primary font-semibold">
                  {replyTicket.code}
                </span>
                <h3 className="font-title text-title-lg text-ink">{replyTicket.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setReplyTicket(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded text-ink-2 hover:bg-surface-2"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form
              onSubmit={(e) => void handleSaveTicketReply(e)}
              className="p-gutter-lg flex flex-col gap-3"
            >
              <div className="rounded border border-line bg-background p-3 font-body text-body-sm text-ink">
                {replyTicket.description}
              </div>

              <div>
                <label className="mb-1 block font-label text-label-sm text-ink">
                  Trạng thái xử lý
                </label>
                <select
                  value={ticketStatus}
                  onChange={(e) => setTicketStatus(e.target.value as TicketStatus)}
                  className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-md text-ink"
                >
                  <option value="Chờ tiếp nhận">Chờ tiếp nhận</option>
                  <option value="Đang xử lý">Đang xử lý</option>
                  <option value="Đã phản hồi">Đã phản hồi</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-label text-label-sm text-ink">
                  Nội dung phản hồi chính thức
                </label>
                <textarea
                  rows={4}
                  required
                  value={ticketReply}
                  onChange={(e) => setTicketReply(e.target.value)}
                  placeholder="Nhập giải đáp chính thức từ Ban Chấp hành Đoàn Khoa..."
                  className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-md text-ink"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={promoteFaq}
                  onChange={(e) => setPromoteFaq(e.target.checked)}
                  className="rounded border-line text-primary focus:ring-primary"
                />
                <span className="font-body text-body-sm text-ink">
                  Lưu giải đáp này thành tài liệu FAQ đã kiểm duyệt &amp; đồng bộ ngay vào Trợ lý AI RAG
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReplyTicket(null)}
                  className="rounded border border-line bg-surface px-4 py-2 font-label text-label-md text-ink"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={savingTicket}
                  className="rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-youth-blue disabled:opacity-60"
                >
                  {savingTicket ? "Đang gửi..." : "Gửi phản hồi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
