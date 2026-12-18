"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DocumentModal } from "@/components/DocumentModal";
import type { HandbookDocument } from "@/lib/types";

const CATEGORIES = [
  "all",
  "Điều lệ và hướng dẫn thực hiện Điều lệ Đoàn",
  "Nghiệp vụ công tác Đoàn",
  "Đoàn phí và quản lý Đoàn viên",
  "Danh hiệu và khen thưởng",
  "Biểu mẫu và hồ sơ",
  "Văn bản hướng dẫn",
];

export default function KnowledgePage() {
  const [docs, setDocs] = useState<HandbookDocument[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [previewDoc, setPreviewDoc] = useState<HandbookDocument | null>(null);

  const fetchDocs = useCallback(async (q: string, cat: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (cat !== "all") params.set("category", cat);
      const res = await fetch(`/api/documents?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { documents: HandbookDocument[] };
        setDocs(data.documents);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchDocs(search, category);
    }, 150);
    return () => clearTimeout(timer);
  }, [search, category, fetchDocs]);

  return (
    <AppShell
      title="Kho tri thức văn bản Đoàn"
      subtitle={`${docs.length} tài liệu chính thống đã được xác thực RAG`}
    >
      {/* Search Bar & Category Chips */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row gap-gutter-sm">
          <div className="relative flex-1 flex items-center">
            <span
              className="material-symbols-outlined text-[20px] text-ink-2 absolute left-3 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nhập từ khóa, số quyết định hoặc tên văn bản..."
              className="w-full rounded bg-surface border border-line pl-10 pr-4 py-2.5 font-body text-body-md text-ink placeholder:text-ink-2 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategory("all");
            }}
            className="px-gutter-md py-2.5 rounded border border-line bg-surface text-ink font-label text-label-lg hover:bg-surface-2 shrink-0"
          >
            Toàn bộ kho
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Lọc theo danh mục văn bản">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={
                  active
                    ? "px-3 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-md transition-colors"
                    : "px-3 py-1.5 rounded-full bg-surface border border-line text-ink-2 hover:text-ink font-label text-label-md transition-colors"
                }
              >
                {cat === "all" ? "Tất cả" : cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Document List Header */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-ink">
              Tài liệu đã kiểm duyệt
            </h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-2 text-ink-2 font-mono text-mono-sm tabular-nums">
              {docs.length}
            </span>
          </div>
          <a
            href="/api/branch/templates/download?topic=all"
            className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>Tải bộ tài liệu tổng hợp</span>
          </a>
        </div>

        {loading ? (
          <div className="bg-surface border border-line rounded-md p-gutter-xl text-center font-body text-body-md text-ink-2">
            Đang tải danh sách văn bản...
          </div>
        ) : docs.length === 0 ? (
          <div className="bg-surface border border-line rounded-md p-gutter-xl text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[32px] text-ink-2">search_off</span>
            <p className="font-title text-title-md text-ink">
              Không tìm thấy văn bản phù hợp
            </p>
            <p className="font-body text-body-sm text-ink-2">
              Thử từ khóa khác hoặc bấm &ldquo;Toàn bộ kho&rdquo; để xem lại tất cả tài liệu.
            </p>
          </div>
        ) : (
          <div className="bg-surface border border-line rounded-md divide-y divide-line">
            {docs.map((doc) => (
              <article
                key={doc.id}
                className="p-gutter-md flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md hover:bg-surface-2/40 transition-colors"
              >
                <div className="flex items-start gap-gutter-md min-w-0">
                  <span className="w-10 h-10 rounded bg-danger-soft text-danger flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[22px]">picture_as_pdf</span>
                  </span>
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="text-left font-title text-title-md text-ink hover:text-primary transition-colors"
                      >
                        {doc.title}
                      </button>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-success-soft text-success font-label text-label-sm shrink-0">
                        Đã xác thực
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-ink-2">
                      {doc.category} · {doc.issuer} ·{" "}
                      <span className="font-mono text-mono-sm">{doc.issued_date}</span> ·{" "}
                      <span className="font-mono text-mono-sm">{doc.code}</span>
                    </p>
                    <p className="font-body text-body-sm text-ink-2 line-clamp-2">
                      {doc.summary}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-gutter-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-line bg-surface hover:bg-surface-2 font-label text-label-md text-ink transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">visibility</span>
                    <span>Xem trước</span>
                  </button>
                  <a
                    href={`/api/documents/${doc.id}/download`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-youth-blue font-label text-label-md transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">download</span>
                    <span>Tải PDF</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <DocumentModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </AppShell>
  );
}
