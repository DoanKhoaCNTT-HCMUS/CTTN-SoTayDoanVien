"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { DocumentModal } from "@/components/DocumentModal";
import { WorkflowCard } from "@/components/WorkflowCard";
import type {
  AttachedTemplateDoc,
  BranchChecklistItem,
  OfficerProfile,
  WorkflowGuidePayload,
} from "@/lib/types";

type TemplateGroupKey =
  | "all"
  | "dang-bo"
  | "hoat-dong"
  | "drl"
  | "tntt"
  | "doan-phi"
  | "quy-chuan";

const TEMPLATE_FILTERS: Array<{ key: TemplateGroupKey; label: string }> = [
  { key: "all", label: "Tất cả mẫu" },
  { key: "dang-bo", label: "Đảng bộ & Phát triển Đảng" },
  { key: "hoat-dong", label: "Hoạt động Chi đoàn (KH/DTKP)" },
  { key: "drl", label: "Điểm rèn luyện" },
  { key: "tntt", label: "Thanh niên tiên tiến" },
  { key: "doan-phi", label: "Đoàn phí" },
  { key: "quy-chuan", label: "Quy chuẩn Truyền thông" },
];

function matchTemplateGroup(tpl: AttachedTemplateDoc, group: TemplateGroupKey): boolean {
  if (group === "all") return true;
  if (group === "dang-bo") {
    return tpl.code.includes("PTĐ") || tpl.code.includes("CĐCT");
  }
  if (group === "hoat-dong") {
    return (
      tpl.code === "BM-KH/ĐCNT" ||
      tpl.code === "BM-DTKP/ĐCNT" ||
      tpl.code === "BM-BBH/ĐCNT" ||
      tpl.code === "BM-TLTT/ĐCNT" ||
      tpl.code === "BB-GB01/ĐCNT" ||
      tpl.code === "07-BM/ĐCNT"
    );
  }
  if (group === "drl") {
    return tpl.code.includes("ĐRL") || tpl.code === "09-HD/ĐTN";
  }
  if (group === "tntt") {
    return tpl.code === "199-QĐ/ĐTN" || tpl.code === "273-TB/ĐTN";
  }
  if (group === "doan-phi") {
    return tpl.code.includes("ĐP") || tpl.code === "15-HD/BTC" || tpl.code === "09-QC/ĐCNT";
  }
  if (group === "quy-chuan") {
    return tpl.code.startsWith("QC-TT");
  }
  return true;
}

function BranchWorkspace() {
  const searchParams = useSearchParams();
  const workflowParam = searchParams.get("workflow");
  const { user } = useAuth();

  const [workflows, setWorkflows] = useState<WorkflowGuidePayload[]>([]);
  const [templates, setTemplates] = useState<AttachedTemplateDoc[]>([]);
  const [officers, setOfficers] = useState<OfficerProfile[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>("phat-trien-dang");
  const [templateGroup, setTemplateGroup] = useState<TemplateGroupKey>("all");
  const [previewDoc, setPreviewDoc] = useState<AttachedTemplateDoc | null>(null);

  const [checklist, setChecklist] = useState<BranchChecklistItem[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [loadingWorkflows, setLoadingWorkflows] = useState(true);
  const detailRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/workflows", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as {
            workflows: WorkflowGuidePayload[];
            templates: AttachedTemplateDoc[];
            officers: OfficerProfile[];
          };
          setWorkflows(data.workflows);
          setTemplates(data.templates);
          setOfficers(data.officers);
          if (workflowParam && data.workflows.some((w) => w.key === workflowParam)) {
            setSelectedKey(workflowParam);
          } else if (data.workflows.length > 0) {
            setSelectedKey(data.workflows[0].key);
          }
        }
      } finally {
        setLoadingWorkflows(false);
      }
    })();
  }, [workflowParam]);

  const loadChecklist = useCallback(async (workflowKey: string) => {
    const res = await fetch(
      `/api/branch/checklist?branch=${encodeURIComponent("Chi đoàn KTTT2024")}&workflow=${encodeURIComponent(workflowKey)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data = (await res.json()) as { items: BranchChecklistItem[] };
      setChecklist(data.items);
    }
  }, []);

  useEffect(() => {
    if (selectedKey) {
      void loadChecklist(selectedKey);
    }
  }, [loadChecklist, selectedKey]);

  const toggleItem = async (item: BranchChecklistItem) => {
    const nextVal = item.is_completed === 1 ? 0 : 1;
    setChecklist((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, is_completed: nextVal } : it))
    );
    await fetch("/api/branch/checklist", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, is_completed: nextVal === 1 }),
    });
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    const res = await fetch("/api/branch/checklist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        branch_name: "Chi đoàn KTTT2024",
        workflow_key: selectedKey,
      }),
    });
    if (res.ok) {
      setNewTaskTitle("");
      await loadChecklist(selectedKey);
    }
  };

  const deleteTask = async (id: number) => {
    await fetch(`/api/branch/checklist?id=${id}`, { method: "DELETE" });
    await loadChecklist(selectedKey);
  };

  const activeWorkflow =
    workflows.find((w) => w.key === selectedKey) ?? workflows[0] ?? null;
  const completedCount = checklist.filter((i) => i.is_completed === 1).length;
  const filteredTemplates = templates.filter((tpl) => matchTemplateGroup(tpl, templateGroup));

  return (
    <AppShell
      title="Góc Chi đoàn"
      subtitle={`Quy trình nghiệp vụ, mẫu văn bản & cán bộ phụ trách · ${user.branch_name}`}
    >
      <div className="flex flex-col gap-gutter-xl">
        {/* Page Header */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-ink">
              Trung tâm Nghiệp vụ, Mẫu Văn bản &amp; Cán bộ phụ trách
            </h1>
            <p className="font-body text-body-md text-ink-2">
              Chọn quy trình (Đảng bộ, Tổ chức hoạt động, Thanh niên tiên tiến, Điểm rèn luyện, Đoàn phí...) để xem từng bước, mở/tải mẫu văn bản gốc và liên hệ đúng cán bộ phụ trách.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/assistant?q=Mu%E1%BB%91n%20l%C3%A0m%20h%E1%BB%93%20s%C6%A1%20%C4%90%E1%BA%A3ng%20b%E1%BB%99%20%2F%20ph%C3%A1t%20tri%E1%BB%83n%20%C4%90%E1%BA%A3ng%20g%E1%BB%93m%20nh%E1%BB%AFng%20b%C6%B0%E1%BB%9Bc%20n%C3%A0o%20v%C3%A0%20c%E1%BA%A7n%20m%E1%BA%ABu%20g%C3%AC%3F"
              className="inline-flex items-center gap-1.5 rounded border border-primary bg-primary-soft/50 px-3.5 py-2 font-label text-label-md text-primary hover:bg-primary-soft"
            >
              <span className="material-symbols-outlined text-[18px]">smart_toy</span>
              <span>Hỏi AI quy trình Đảng bộ</span>
            </Link>
            <a
              href="/api/branch/templates/download?topic=all"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-youth-blue transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">folder_zip</span>
              <span>Tải cẩm nang tóm tắt</span>
            </a>
          </div>
        </section>

        {/* 1. Workflow Selector Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-gutter-md items-stretch">
          {loadingWorkflows
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-40 rounded-md border border-line bg-surface animate-pulse"
                />
              ))
            : workflows.map((wf) => {
                const isSelected = wf.key === selectedKey;
                return (
                  <button
                    key={wf.key}
                    type="button"
                    onClick={() => {
                      setSelectedKey(wf.key);
                      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className={`text-left bg-surface border rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm transition-all ${
                      isSelected
                        ? "border-primary ring-2 ring-primary/15 bg-primary-soft/15"
                        : "border-line hover:border-primary"
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`w-9 h-9 rounded flex items-center justify-center ${
                            isSelected
                              ? "bg-primary text-on-primary"
                              : "bg-primary-soft text-primary"
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px]">{wf.icon}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-surface-2 text-ink-2 font-mono text-mono-sm">
                          {wf.badge}
                        </span>
                      </div>
                      <h2 className="font-title text-title-md text-ink">{wf.title}</h2>
                      <p className="font-body text-body-sm text-ink-2 line-clamp-2">
                        {wf.summary}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-line w-full">
                      <span className="font-mono text-mono-sm text-ink-2">
                        {wf.templates.length} mẫu · {wf.officers.length} cán bộ
                      </span>
                      <span className="font-label text-label-sm text-primary">
                        {isSelected ? "Đang chọn ✓" : "Xem quy trình →"}
                      </span>
                    </div>
                  </button>
                );
              })}
        </section>

        {/* 2. Active Workflow Detail (Steps + Attached Templates + Officers) + Interactive Checklist */}
        {activeWorkflow && (
          <section
            ref={detailRef}
            id="step-checklist-panel"
            className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start"
          >
            <div className="lg:col-span-8">
              <WorkflowCard workflow={activeWorkflow} compact />
            </div>

            {/* Interactive Checklist backed by SQLite per workflow_key */}
            <div className="lg:col-span-4 bg-surface border border-line rounded-md p-gutter-lg flex flex-col gap-gutter-md sticky top-20">
              <div className="flex items-start justify-between gap-2 border-b border-line pb-gutter-sm">
                <div>
                  <h2 className="font-title text-title-lg text-ink">Checklist tiến độ hồ sơ</h2>
                  <p className="font-body text-body-sm text-ink-2">
                    Lưu theo quy trình: <strong className="text-ink">{activeWorkflow.key}</strong>
                  </p>
                </div>
                <span
                  id="checklist-progress"
                  className="px-2.5 py-1 rounded-full bg-primary-soft text-primary font-mono text-mono-sm tabular-nums shrink-0"
                >
                  {completedCount}/{checklist.length} xong
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className="group flex items-start justify-between gap-2 rounded border border-line bg-background p-2.5 hover:border-primary/50 transition-colors"
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={item.is_completed === 1}
                        onChange={() => void toggleItem(item)}
                        className="mt-0.5 rounded border-line text-primary focus:ring-primary"
                      />
                      <span
                        className={`font-body text-body-sm ${
                          item.is_completed === 1 ? "line-through text-ink-2" : "text-ink"
                        }`}
                      >
                        {item.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => void deleteTask(item.id)}
                      aria-label="Xóa đầu việc"
                      className="opacity-0 group-hover:opacity-100 text-ink-2 hover:text-danger transition-opacity p-0.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={(e) => void addTask(e)} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Thêm đầu việc riêng của Chi đoàn..."
                  className="flex-1 rounded border border-line bg-surface px-3 py-1.5 font-body text-body-sm text-ink focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="submit"
                  className="rounded bg-primary px-3 py-1.5 font-label text-label-md text-on-primary hover:bg-youth-blue shrink-0"
                >
                  Thêm
                </button>
              </form>
            </div>
          </section>
        )}

        {/* 3. Kho toàn bộ Mẫu văn bản & Quy chuẩn đính kèm */}
        <section className="bg-surface border border-line rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-line pb-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-ink">
                Kho toàn bộ Mẫu văn bản &amp; Quy chuẩn đính kèm ({filteredTemplates.length})
              </h2>
              <p className="font-body text-body-sm text-ink-2">
                Toàn bộ biểu mẫu thật từ thư mục knowledge-base: xem trước nội dung mẫu, sao chép nhanh hoặc tải file gốc (.docx, .xlsx, .pdf, .md).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {TEMPLATE_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setTemplateGroup(f.key)}
                className={`px-3 py-1.5 rounded-full font-label text-label-sm border transition-colors ${
                  templateGroup === f.key
                    ? "border-primary bg-primary text-on-primary"
                    : "border-line bg-background text-ink-2 hover:border-primary hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {filteredTemplates.map((tpl) => (
              <article
                key={tpl.id}
                className="rounded-md border border-line bg-background p-gutter-md flex flex-col justify-between gap-3 hover:border-primary transition-colors"
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-primary-soft text-primary font-mono text-mono-sm">
                      {tpl.code}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-surface-2 text-ink-2 font-mono text-mono-sm">
                      {tpl.file_size}
                    </span>
                  </div>
                  <h3 className="font-title text-title-md text-ink">{tpl.title}</h3>
                  <p className="font-body text-body-sm text-ink-2 line-clamp-2">{tpl.summary}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(tpl)}
                    className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
                  >
                    <span className="material-symbols-outlined text-[16px]">visibility</span>
                    <span>Xem trước mẫu</span>
                  </button>
                  <a
                    href={`/api/documents/${tpl.id}/download`}
                    className="inline-flex items-center gap-1 rounded border border-line bg-surface px-2.5 py-1 font-label text-label-sm text-ink hover:bg-surface-2"
                  >
                    <span className="material-symbols-outlined text-[15px]">download</span>
                    <span>Tải file gốc</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 4. Danh bạ Cán bộ phụ trách Đoàn Khoa & Đoàn Trường */}
        <section className="bg-surface border border-line rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-ink">
                Danh bạ Cán bộ phụ trách nghiệp vụ Đoàn Khoa &amp; Đoàn Trường
              </h2>
              <p className="font-body text-body-sm text-ink-2">
                Thông tin Ban Điều hành theo Đề án CTTN 2026 - 2027 và đầu mối tiếp nhận hồ sơ tại Trường ĐH KHTN.
              </p>
            </div>
            <Link
              href="/inbox"
              className="inline-flex items-center gap-1.5 rounded bg-primary px-3.5 py-2 font-label text-label-md text-on-primary hover:bg-youth-blue"
            >
              <span className="material-symbols-outlined text-[18px]">mail</span>
              <span>Gửi thắc mắc đến BCH</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {officers.map((off) => (
              <div
                key={off.id}
                className="rounded-md border border-line bg-background p-gutter-md flex items-start gap-3"
              >
                <span className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">badge</span>
                </span>
                <div className="min-w-0 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-title text-title-md text-ink">{off.fullName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-surface-2 text-ink-2 font-label text-label-sm">
                      {off.scope === "university" ? "Đoàn Trường" : "Đoàn Khoa CNTT"}
                    </span>
                  </div>
                  <div className="font-label text-label-sm text-primary">{off.position}</div>
                  <p className="font-body text-body-sm text-ink-2">{off.responsibility}</p>
                  {off.email && (
                    <div className="font-mono text-mono-sm text-ink break-all">
                      {off.email}
                    </div>
                  )}
                  {off.office && (
                    <div className="font-body text-body-sm text-ink-2">{off.office}</div>
                  )}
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

export default function BranchPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Góc Chi đoàn" badgeText="Nghiệp vụ & Mẫu văn bản">
          <div className="p-gutter-lg font-body text-body-md text-ink-2">
            Đang tải trung tâm nghiệp vụ Chi đoàn...
          </div>
        </AppShell>
      }
    >
      <BranchWorkspace />
    </Suspense>
  );
}
