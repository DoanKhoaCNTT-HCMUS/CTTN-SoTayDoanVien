"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { AttachedTemplateDoc, HandbookDocument } from "@/lib/types";

type PreviewableDoc = HandbookDocument | AttachedTemplateDoc;

interface DocumentModalProps {
  doc: PreviewableDoc | null;
  onClose: () => void;
}

export function DocumentModal({ doc, onClose }: DocumentModalProps) {
  const [copied, setCopied] = useState(false);

  if (!doc) return null;

  const isRagVerified = "rag_indexed" in doc ? Boolean(doc.rag_indexed) : true;
  const downloadCount = "download_count" in doc ? doc.download_count : null;

  const handleCopyContent = async () => {
    try {
      await navigator.clipboard.writeText(doc.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-modal-title"
    >
      <div className="w-full max-w-3xl rounded-lg border border-line bg-surface shadow-lg overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-start justify-between gap-4 border-b border-line px-gutter-lg py-gutter-md bg-surface-2/60">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-primary-soft text-primary font-mono text-mono-sm">
                {doc.code}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-soft text-success font-label text-label-sm">
                <span className="material-symbols-outlined text-[14px]">verified</span>
                {isRagVerified ? "Đã xác thực RAG" : "Bản lưu trữ"}
              </span>
              <span className="font-mono text-mono-sm text-ink-2">{doc.issued_date}</span>
            </div>
            <h2 id="doc-modal-title" className="font-title text-title-lg text-ink">
              {doc.title}
            </h2>
            <p className="font-body text-body-sm text-ink-2">
              {doc.category} · {doc.issuer}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ xem văn bản"
            className="inline-flex h-8 w-8 items-center justify-center rounded text-ink-2 hover:bg-surface-2 hover:text-ink shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
          <div className="rounded-md border border-line bg-background p-gutter-md">
            <div className="font-label text-label-sm uppercase tracking-wider text-ink-2 mb-1">
              Tóm tắt nội dung
            </div>
            <p className="font-body text-body-md text-ink">{doc.summary}</p>
          </div>

          <div className="rounded-md border border-line bg-surface-2/30 p-gutter-md">
            <div className="flex items-center justify-between mb-2 pb-2 border-b border-line">
              <span className="font-label text-label-sm uppercase tracking-wider text-ink-2">
                Nội dung mẫu văn bản
              </span>
              <span className="font-mono text-mono-sm text-ink-2">{doc.file_size}</span>
            </div>
            <div className="whitespace-pre-line font-body text-body-md text-ink leading-relaxed">
              {doc.content}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-line px-gutter-lg py-gutter-md bg-surface">
          <span className="font-body text-body-sm text-ink-2">
            {doc.file_size}
            {downloadCount !== null ? ` · ${downloadCount} lượt tải` : ""}
          </span>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => void handleCopyContent()}
              className="inline-flex items-center gap-1.5 rounded border border-line bg-surface px-3 py-2 font-label text-label-md text-ink hover:bg-surface-2"
            >
              <span className="material-symbols-outlined text-[18px] text-ink-2">content_copy</span>
              <span>{copied ? "Đã sao chép mẫu" : "Sao chép mẫu"}</span>
            </button>
            <Link
              href={`/assistant?q=${encodeURIComponent(`Hướng dẫn sử dụng và điền biểu mẫu "${doc.title}" (${doc.code})`)}`}
              className="inline-flex items-center gap-1.5 rounded border border-line bg-surface px-3 py-2 font-label text-label-md text-ink hover:bg-surface-2"
            >
              <span className="material-symbols-outlined text-[18px] text-primary">smart_toy</span>
              <span>Hỏi AI về mẫu này</span>
            </Link>
            <a
              href={`/api/documents/${doc.id}/download`}
              className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-youth-blue"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Tải file gốc</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
