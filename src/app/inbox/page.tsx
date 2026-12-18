"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import type { TicketRecord } from "@/lib/types";

const TICKET_CATEGORIES = [
  "Tài chính Đoàn & Đoàn phí",
  "Chuyển sinh hoạt Đoàn",
  "Công tác phát triển Đảng",
  "Phong trào tình nguyện",
  "Danh hiệu & Khen thưởng",
];

function statusPillClass(status: TicketRecord["status"]): string {
  if (status === "Đã phản hồi") return "bg-success-soft text-success";
  if (status === "Đang xử lý") return "bg-warning-soft text-warning";
  return "bg-surface-2 text-ink";
}

function statusDotClass(status: TicketRecord["status"]): string {
  if (status === "Đã phản hồi") return "bg-success";
  if (status === "Đang xử lý") return "bg-warning";
  return "bg-ink-2";
}

function InboxContent() {
  const searchParams = useSearchParams();
  const { user, refreshStats } = useAuth();

  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [category, setCategory] = useState(TICKET_CATEGORIES[0]);
  const [title, setTitle] = useState(searchParams.get("title") ?? "");
  const [description, setDescription] = useState(searchParams.get("description") ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [selectedTicket, setSelectedTicket] = useState<TicketRecord | null>(null);

  const loadTickets = useCallback(async (st: string) => {
    const params = new URLSearchParams();
    if (st !== "all") params.set("status", st);
    const res = await fetch(`/api/tickets?${params.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { tickets: TicketRecord[] };
      setTickets(data.tickets);
    }
  }, []);

  useEffect(() => {
    void loadTickets(statusFilter);
  }, [statusFilter, loadTickets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);
    if (!title.trim()) {
      setFeedbackMsg({ type: "err", text: "Vui lòng nhập tiêu đề câu hỏi." });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("category", category);
      formData.append("title", title.trim());
      formData.append("description", description.trim() || title.trim());
      formData.append("sender_name", user.full_name);
      formData.append("sender_branch", user.branch_name);
      if (file) {
        formData.append("attachment", file);
      }

      const res = await fetch("/api/tickets", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { ticket?: TicketRecord; error?: string };
      if (!res.ok || !data.ticket) {
        setFeedbackMsg({ type: "err", text: data.error ?? "Không thể gửi thắc mắc." });
        return;
      }

      setTitle("");
      setDescription("");
      setFile(null);
      setFeedbackMsg({
        type: "ok",
        text: `Đã tiếp nhận câu hỏi ${data.ticket.code}. Ban Chấp hành Đoàn Khoa sẽ phản hồi sớm nhất.`,
      });
      await loadTickets(statusFilter);
      void refreshStats();
    } catch {
      setFeedbackMsg({ type: "err", text: "Lỗi kết nối máy chủ." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Hộp thư thắc mắc"
      subtitle="Kênh tiếp nhận và giải đáp trực tiếp giữa Đoàn viên và Ban Chấp hành Đoàn Khoa CNTT"
    >
      <div className="flex flex-col gap-gutter-xl">
        {/* New Inquiry Form */}
        <section className="bg-surface border border-line rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="border-b border-line pb-gutter-sm">
            <h1 className="font-headline text-headline-md text-ink">
              Gửi câu hỏi mới đến Ban Chấp hành Đoàn trường &amp; Đoàn Khoa
            </h1>
            <p className="font-body text-body-sm text-ink-2">
              Dành cho các trường hợp cần cán bộ Đoàn xác minh trực tiếp hoặc Trợ lý AI chưa có đủ văn bản quy định.
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-gutter-md">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div>
                <label
                  htmlFor="inq-cat"
                  className="mb-1 block font-label text-label-md text-ink"
                >
                  Phân mục thắc mắc
                </label>
                <select
                  id="inq-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-md text-ink focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  {TICKET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <p className="mt-1 font-body text-body-sm text-ink-2">
                  Chọn đúng danh mục để câu hỏi được chuyển đến bộ phận phụ trách nhanh chóng.
                </p>
              </div>

              <div>
                <label
                  htmlFor="inq-title"
                  className="mb-1 block font-label text-label-md text-ink"
                >
                  Tiêu đề câu hỏi
                </label>
                <input
                  id="inq-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Nhập tóm tắt vấn đề bạn cần giải đáp..."
                  className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-md text-ink focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="inq-desc"
                className="mb-1 block font-label text-label-md text-ink"
              >
                Mô tả chi tiết
              </label>
              <textarea
                id="inq-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Cung cấp đầy đủ thông tin (Chi đoàn, học kỳ, tình huống cụ thể) giúp cán bộ Đoàn hỗ trợ chính xác hơn..."
                className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-md text-ink focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md rounded border border-dashed border-line bg-background p-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[20px] text-primary shrink-0">
                  attach_file
                </span>
                <div className="min-w-0">
                  <div className="font-label text-label-md text-ink">
                    {file ? file.name : "Tệp đính kèm (tùy chọn)"}
                  </div>
                  <div className="font-body text-body-sm text-ink-2">
                    Tải lên minh chứng hoặc tệp đính kèm (PDF, DOCX, JPG, PNG, tối đa 10MB)
                  </div>
                </div>
              </div>
              <label className="cursor-pointer inline-flex items-center justify-center rounded border border-line bg-surface px-3 py-1.5 font-label text-label-md text-ink hover:bg-surface-2 shrink-0">
                <span>Chọn tệp</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>
            </div>

            {feedbackMsg && (
              <div
                className={`rounded border px-3 py-2 font-body text-body-sm ${
                  feedbackMsg.type === "ok"
                    ? "border-success/30 bg-success-soft text-success"
                    : "border-danger/30 bg-danger-soft text-danger"
                }`}
              >
                {feedbackMsg.text}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded bg-primary px-5 py-2.5 font-label text-label-lg text-on-primary hover:bg-youth-blue disabled:opacity-60 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
                <span>{submitting ? "Đang gửi..." : "Gửi câu hỏi"}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Ticket History */}
        <section className="flex flex-col gap-gutter-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-ink">
                Lịch sử câu hỏi đã gửi
              </h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-2 text-ink-2 font-mono text-mono-sm tabular-nums">
                {tickets.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="status-filter" className="font-label text-label-md text-ink-2">
                Lọc theo trạng thái
              </label>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded border border-line bg-surface px-3 py-1.5 font-label text-label-md text-ink focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="Chờ tiếp nhận">Chờ tiếp nhận</option>
                <option value="Đang xử lý">Đang xử lý</option>
                <option value="Đã phản hồi">Đã phản hồi</option>
              </select>
            </div>
          </div>

          <div className="bg-surface border border-line rounded-md divide-y divide-line">
            {tickets.map((t) => (
              <article
                key={t.id}
                onClick={() => setSelectedTicket(t)}
                className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md hover:bg-surface-2/40 cursor-pointer transition-colors"
              >
                <div className="flex items-start gap-gutter-sm min-w-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-full mt-2 shrink-0 ${statusDotClass(t.status)}`}
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1 min-w-0">
                    <h3 className="font-title text-title-md text-ink">{t.title}</h3>
                    <p className="font-body text-body-sm text-ink-2">
                      Phân mục: {t.category} ·{" "}
                      <span className="font-mono text-mono-sm">{t.created_at}</span> ·{" "}
                      <span className="font-mono text-mono-sm">{t.code}</span>
                      {t.attachment_name ? ` · Đính kèm: ${t.attachment_name}` : ""}
                    </p>
                    {t.admin_reply && (
                      <p className="font-body text-body-sm text-success line-clamp-1">
                        Phản hồi từ {t.replied_by}: {t.admin_reply}
                      </p>
                    )}
                  </div>
                </div>
                <span
                  className={`self-start sm:self-center inline-flex items-center px-2.5 py-1 rounded-full font-label text-label-sm shrink-0 ${statusPillClass(
                    t.status
                  )}`}
                >
                  {t.status}
                </span>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Ticket Detail Modal */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-lg border border-line bg-surface shadow-lg overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-line px-gutter-lg py-gutter-md bg-surface-2/60">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-mono-sm text-primary font-semibold">
                    {selectedTicket.code}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-label text-label-sm ${statusPillClass(
                      selectedTicket.status
                    )}`}
                  >
                    {selectedTicket.status}
                  </span>
                </div>
                <h3 className="font-title text-title-lg text-ink">{selectedTicket.title}</h3>
                <p className="font-body text-body-sm text-ink-2">
                  {selectedTicket.sender_name} ({selectedTicket.sender_branch}) ·{" "}
                  {selectedTicket.created_at}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded text-ink-2 hover:bg-surface-2"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              <div>
                <div className="font-label text-label-sm uppercase text-ink-2 mb-1">
                  Nội dung thắc mắc ({selectedTicket.category})
                </div>
                <p className="font-body text-body-md text-ink whitespace-pre-line">
                  {selectedTicket.description}
                </p>
              </div>

              {selectedTicket.attachment_name && (
                <a
                  href={`/api/tickets/${selectedTicket.id}/attachment`}
                  className="inline-flex items-center gap-2 self-start rounded border border-line bg-background px-3 py-1.5 font-label text-label-md text-primary hover:bg-surface-2"
                >
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  <span>Tải tệp đính kèm: {selectedTicket.attachment_name}</span>
                </a>
              )}

              {selectedTicket.admin_reply ? (
                <div className="rounded-md border border-success/30 bg-success-soft/50 p-gutter-md flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-title text-title-md text-success">
                      Phản hồi chính thức
                    </span>
                    <span className="font-mono text-mono-sm text-ink-2">
                      {selectedTicket.replied_at}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-ink whitespace-pre-line">
                    {selectedTicket.admin_reply}
                  </p>
                  <div className="font-body text-body-sm text-ink-2 pt-1">
                    Người phản hồi: {selectedTicket.replied_by}
                  </div>
                </div>
              ) : (
                <div className="rounded-md border border-line bg-background p-3 font-body text-body-sm text-ink-2">
                  Câu hỏi đang được Ban Chấp hành Đoàn Khoa phân công bộ phận phụ trách giải đáp.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function InboxPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Hộp thư thắc mắc">
          <div className="p-gutter-lg font-body text-body-md text-ink-2">
            Đang tải Hộp thư thắc mắc...
          </div>
        </AppShell>
      }
    >
      <InboxContent />
    </Suspense>
  );
}
