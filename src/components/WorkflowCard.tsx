"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DocumentModal } from "@/components/DocumentModal";
import type { AttachedTemplateDoc, WorkflowGuidePayload } from "@/lib/types";

interface WorkflowCardProps {
  workflow: WorkflowGuidePayload;
  compact?: boolean;
}

export function WorkflowCard({ workflow, compact = false }: WorkflowCardProps) {
  const [previewDoc, setPreviewDoc] = useState<AttachedTemplateDoc | null>(null);

  const tplByCode = new Map<string, AttachedTemplateDoc>();
  for (const tpl of workflow.templates) {
    tplByCode.set(tpl.code, tpl);
  }

  return (
    <>
      <div className="rounded-lg border border-primary/25 bg-primary-soft/20 p-gutter-md flex flex-col gap-gutter-md">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-gutter-sm">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">{workflow.icon}</span>
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-title text-title-md text-ink">{workflow.title}</h3>
                <span className="px-2 py-0.5 rounded-full bg-primary-soft text-primary font-mono text-mono-sm">
                  {workflow.badge}
                </span>
              </div>
              <p className="font-body text-body-sm text-ink-2 mt-0.5">{workflow.summary}</p>
            </div>
          </div>
          {!compact && (
            <Link
              href={`/branch?workflow=${encodeURIComponent(workflow.key)}`}
              className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline shrink-0"
            >
              <span>Mở Checklist Chi đoàn</span>
              <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
            </Link>
          )}
        </div>

        {/* 1. Các bước thực hiện */}
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-sm uppercase tracking-wider text-ink-2">
            Các bước thực hiện ({workflow.steps.length} bước)
          </span>
          <ol className="flex flex-col gap-2.5">
            {workflow.steps.map((s) => (
              <li
                key={s.step}
                className="flex items-start gap-2.5 rounded-md border border-line bg-surface p-3"
              >
                <span className="w-6 h-6 rounded-full bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0 mt-0.5">
                  {s.step}
                </span>
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="font-title text-title-md text-ink">{s.title}</div>
                  <p className="font-body text-body-sm text-ink-2 leading-relaxed">
                    {s.description}
                  </p>
                  {s.templateCodes && s.templateCodes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {s.templateCodes.map((code) => {
                        const tpl = tplByCode.get(code);
                        if (!tpl) return null;
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setPreviewDoc(tpl)}
                            className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary-soft/60 px-2 py-0.5 font-mono text-mono-sm text-primary hover:bg-primary hover:text-on-primary transition-colors"
                          >
                            <span className="material-symbols-outlined text-[14px]">
                              description
                            </span>
                            <span>Xem mẫu {tpl.code}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* 2. Mẫu văn bản đính kèm */}
        {workflow.templates.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm uppercase tracking-wider text-ink-2">
              Mẫu văn bản &amp; tài liệu đính kèm ({workflow.templates.length} mẫu)
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {workflow.templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="rounded-md border border-line bg-surface p-3 flex flex-col justify-between gap-2"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-primary-soft text-primary font-mono text-mono-sm">
                        {tpl.code}
                      </span>
                      <span className="font-mono text-mono-sm text-ink-2">{tpl.file_size}</span>
                    </div>
                    <div className="font-title text-title-md text-ink line-clamp-2">
                      {tpl.title}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(tpl)}
                      className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
                    >
                      <span className="material-symbols-outlined text-[15px]">visibility</span>
                      <span>Xem trước mẫu</span>
                    </button>
                    <a
                      href={`/api/documents/${tpl.id}/download`}
                      className="inline-flex items-center gap-1 rounded border border-line bg-background px-2.5 py-1 font-label text-label-sm text-ink hover:bg-surface-2"
                    >
                      <span className="material-symbols-outlined text-[15px]">download</span>
                      <span>Tải file gốc</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. Cán bộ phụ trách liên hệ */}
        {workflow.officers.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm uppercase tracking-wider text-ink-2">
                Cán bộ phụ trách &amp; đầu mối tiếp nhận ({workflow.officers.length})
              </span>
              <Link
                href="/inbox"
                className="font-label text-label-sm text-primary hover:underline"
              >
                Gửi câu hỏi qua Hộp thư →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {workflow.officers.map((off) => (
                <div
                  key={off.id}
                  className="rounded-md border border-line bg-surface p-3 flex items-start gap-2.5"
                >
                  <span className="w-8 h-8 rounded-full bg-surface-2 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]">person</span>
                  </span>
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-title text-title-md text-ink">{off.fullName}</span>
                      <span className="px-1.5 py-0.5 rounded bg-surface-2 text-ink-2 font-label text-label-sm">
                        {off.scope === "university" ? "Đoàn Trường" : "Đoàn Khoa CNTT"}
                      </span>
                    </div>
                    <div className="font-label text-label-sm text-primary">{off.position}</div>
                    <p className="font-body text-body-sm text-ink-2">{off.responsibility}</p>
                    {off.email && (
                      <div className="font-mono text-mono-sm text-ink pt-0.5 break-all">
                        Email: {off.email}
                      </div>
                    )}
                    {off.office && (
                      <div className="font-body text-body-sm text-ink-2">
                        Nơi tiếp nhận: {off.office}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <DocumentModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </>
  );
}
