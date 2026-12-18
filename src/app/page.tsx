"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { DocumentModal } from "@/components/DocumentModal";
import type { HandbookDocument } from "@/lib/types";

const SUGGESTED_QUESTIONS = [
  {
    icon: "gavel",
    label: "Quyền và nghĩa vụ",
    question: "Đoàn viên có những quyền và nghĩa vụ gì?",
  },
  {
    icon: "swap_horiz",
    label: "Chuyển sinh hoạt Đoàn",
    question: "Thủ tục chuyển sinh hoạt Đoàn như thế nào?",
  },
  {
    icon: "payments",
    label: "Sử dụng đoàn phí",
    question: "Mức đóng đoàn phí hàng tháng của đoàn viên sinh viên là bao nhiêu?",
  },
  {
    icon: "military_tech",
    label: "Thanh niên tiên tiến làm theo lời Bác",
    question: "Làm thế nào để đạt danh hiệu Thanh niên tiên tiến làm theo lời Bác tại ĐH KHTN?",
  },
];

export default function HomePage() {
  const router = useRouter();
  const { stats } = useAuth();
  const [question, setQuestion] = useState("");
  const [latestDocs, setLatestDocs] = useState<HandbookDocument[]>([]);
  const [previewDoc, setPreviewDoc] = useState<HandbookDocument | null>(null);

  useEffect(() => {
    fetch("/api/documents?limit=3", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { documents?: HandbookDocument[] }) => {
        if (data.documents) setLatestDocs(data.documents);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    router.push(`/assistant?q=${encodeURIComponent(q)}`);
  };

  return (
    <AppShell
      title="Sổ tay Đoàn viên thông minh"
      badgeText="ĐH KHTN · VNU-HCM"
    >
      <div className="flex flex-col gap-section">
        {/* Hero + Prominent AI Assistant Prompt Box */}
        <section className="flex flex-col items-center text-center gap-gutter-lg pt-gutter-sm">
          <div className="flex flex-col items-center gap-gutter-sm max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-soft text-on-primary-soft font-label text-label-md">
              <span className="w-2 h-2 rounded-full bg-youth-red" aria-hidden="true" />
              <span>Đoàn TNCS Hồ Chí Minh · Khoa Công nghệ Thông tin</span>
            </div>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink text-balance">
              Sổ tay Đoàn viên thông minh
            </h1>
            <p className="font-body text-body-lg text-ink-2 text-pretty">
              Tra cứu dễ dàng – Giải đáp chính xác – Kết nối hiệu quả
            </p>
          </div>

          {/* AI Prompt Box */}
          <div className="w-full max-w-3xl bg-surface border border-line rounded-lg shadow-sm p-gutter-md flex flex-col gap-gutter-md text-left">
            <div className="flex items-center justify-between border-b border-line pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-7 h-7 rounded bg-primary-soft text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    smart_toy
                  </span>
                </span>
                <span className="font-title text-title-md text-ink">AI RAG Đoàn TN</span>
                <span className="font-body text-body-sm text-ink-2 hidden sm:inline">
                  · Được huấn luyện trên văn bản chính thống của Đoàn
                </span>
              </div>
              <Link
                href="/assistant"
                className="font-label text-label-md text-primary hover:underline"
              >
                Mở không gian chat
              </Link>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-sm">
              <label htmlFor="home-ai-input" className="sr-only">
                Đặt câu hỏi cho Trợ lý AI
              </label>
              <textarea
                id="home-ai-input"
                name="q"
                rows={2}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (question.trim()) {
                      router.push(`/assistant?q=${encodeURIComponent(question.trim())}`);
                    }
                  }
                }}
                placeholder="Bạn muốn tìm hiểu điều gì về công tác Đoàn?"
                className="w-full resize-none border-0 bg-surface-2 rounded p-3 font-body text-body-md text-ink placeholder:text-ink-2 focus:ring-2 focus:ring-primary/20 focus:bg-surface focus:outline-none transition-colors duration-state-change"
              />
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-1">
                <p className="font-body text-body-sm text-ink-2">
                  Trợ lý có thể nhầm lẫn. Hãy kiểm tra các văn bản chính thức được đính kèm.
                </p>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-youth-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    send
                  </span>
                  <span>Gửi câu hỏi</span>
                </button>
              </div>
            </form>
          </div>

          {/* 4 Suggested Questions */}
          <div className="w-full max-w-3xl flex flex-col gap-gutter-sm text-left">
            <span className="font-label text-label-md text-ink-2">Câu hỏi gợi ý</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              {SUGGESTED_QUESTIONS.map((item) => (
                <Link
                  key={item.label}
                  href={`/assistant?q=${encodeURIComponent(item.question)}`}
                  className="flex items-start gap-gutter-sm p-3 rounded border border-line bg-surface hover:border-primary hover:bg-primary-soft/20 text-left transition-colors duration-state-change"
                >
                  <span
                    className="material-symbols-outlined text-[18px] text-primary mt-0.5 shrink-0"
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <div>
                    <div className="font-title text-title-md text-ink">{item.label}</div>
                    <div className="font-body text-body-sm text-ink-2">{item.question}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Quick Access Grid */}
        <section aria-labelledby="quick-access-heading" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 id="quick-access-heading" className="font-headline text-headline-md text-ink">
              Truy cập nhanh
            </h2>
            <span className="font-body text-body-sm text-ink-2">
              Đoàn TNCS Hồ Chí Minh · Khoa CNTT
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
            <Link
              href="/knowledge"
              className="group bg-surface border border-line rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md hover:border-primary transition-colors duration-state-change"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="w-9 h-9 rounded bg-primary-soft text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    description
                  </span>
                </div>
                <h3 className="font-title text-title-md text-ink group-hover:text-primary transition-colors">
                  Văn bản chính thức
                </h3>
                <p className="font-body text-body-sm text-ink-2">
                  Kho tài liệu, điều lệ và hướng dẫn công tác Đoàn.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-line">
                <span className="font-mono text-mono-sm text-ink-2 tabular-nums">
                  {stats.approvedDocuments} tài liệu đã xác thực
                </span>
                <span className="font-label text-label-md text-primary">Xem kho →</span>
              </div>
            </Link>

            <Link
              href="/branch"
              className="group bg-surface border border-line rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md hover:border-primary transition-colors duration-state-change"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="w-9 h-9 rounded bg-primary-soft text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    assignment
                  </span>
                </div>
                <h3 className="font-title text-title-md text-ink group-hover:text-primary transition-colors">
                  Thủ tục Đoàn viên
                </h3>
                <p className="font-body text-body-sm text-ink-2">
                  Hướng dẫn các bước làm thủ tục hành chính và Đại hội Chi đoàn.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-line">
                <span className="font-mono text-mono-sm text-ink-2 tabular-nums">
                  6 chuyên mục nghiệp vụ
                </span>
                <span className="font-label text-label-md text-primary">Xem ngay →</span>
              </div>
            </Link>

            <Link
              href="/inbox"
              className="group bg-surface border border-line rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md hover:border-primary transition-colors duration-state-change"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="w-9 h-9 rounded bg-primary-soft text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    quiz
                  </span>
                </div>
                <h3 className="font-title text-title-md text-ink group-hover:text-primary transition-colors">
                  Hộp thư thắc mắc
                </h3>
                <p className="font-body text-body-sm text-ink-2">
                  Gửi thắc mắc trực tiếp đến Ban Chấp hành Đoàn Khoa & theo dõi xử lý.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-line">
                <span className="font-mono text-mono-sm text-ink-2 tabular-nums">
                  {stats.openTickets} phiếu đang xử lý
                </span>
                <span className="font-label text-label-md text-primary">Mở hộp thư →</span>
              </div>
            </Link>

            <Link
              href="/red-addresses"
              className="group bg-surface border border-line rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md hover:border-primary transition-colors duration-state-change"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="w-9 h-9 rounded bg-primary-soft text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    emoji_events
                  </span>
                </div>
                <h3 className="font-title text-title-md text-ink group-hover:text-primary transition-colors">
                  Địa chỉ đỏ &amp; Danh hiệu
                </h3>
                <p className="font-body text-body-sm text-ink-2">
                  Hành trình về nguồn giáo dục truyền thống cho các Chi đoàn Khoa CNTT.
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-line">
                <span className="font-mono text-mono-sm text-ink-2 tabular-nums">
                  {stats.redAddressesCount} di tích lịch sử
                </span>
                <span className="font-label text-label-md text-primary">Khám phá →</span>
              </div>
            </Link>
          </div>
        </section>

        {/* Latest Official Updates */}
        <section aria-labelledby="latest-updates-heading" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-gutter-sm">
              <h2 id="latest-updates-heading" className="font-headline text-headline-md text-ink">
                Văn bản và thông tin mới cập nhật
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-surface-2 text-ink-2 font-mono text-mono-sm tabular-nums">
                {stats.approvedDocuments}
              </span>
            </div>
            <Link href="/knowledge" className="font-label text-label-lg text-primary hover:underline">
              Xem tất cả
            </Link>
          </div>

          <div className="bg-surface border border-line rounded-md divide-y divide-line">
            {latestDocs.map((doc) => (
              <div
                key={doc.id}
                className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md hover:bg-surface-2/40 transition-colors duration-state-change"
              >
                <div className="flex items-start gap-gutter-md min-w-0">
                  <span className="w-9 h-9 rounded bg-danger-soft text-danger flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      picture_as_pdf
                    </span>
                  </span>
                  <div className="flex flex-col gap-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="text-left font-title text-title-md text-ink hover:text-primary transition-colors"
                    >
                      {doc.title}
                    </button>
                    <p className="font-body text-body-sm text-ink-2">
                      {doc.issuer} · <span className="font-mono text-mono-sm">{doc.issued_date}</span> ·{" "}
                      <span className="font-mono text-mono-sm">{doc.code}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-gutter-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-line bg-surface hover:bg-surface-2 font-label text-label-md text-ink transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      visibility
                    </span>
                    <span>Xem</span>
                  </button>
                  <a
                    href={`/api/documents/${doc.id}/download`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-line bg-surface hover:bg-surface-2 font-label text-label-md text-ink transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      download
                    </span>
                    <span>Tải về</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <DocumentModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </AppShell>
  );
}
