"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { WorkflowCard } from "@/components/WorkflowCard";
import type { ChatMessageRecord, CitationItem } from "@/lib/types";

function renderFormattedText(text: string) {
  const lines = text.split("\n");
  return (
    <div className="flex flex-col gap-1.5 font-body text-body-md text-ink">
      {lines.map((line, i) => {
        if (!line.trim()) return null;
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i} className="leading-relaxed">
            {parts.map((part, j) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={j} className="font-semibold text-ink">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <React.Fragment key={j}>{part}</React.Fragment>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}

function formatTimeNow(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function AssistantWorkspace() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const { refreshStats } = useAuth();

  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [sourceModal, setSourceModal] = useState<CitationItem | null>(null);
  const [aiConfig, setAiConfig] = useState<{
    provider: "deepseek" | "gemini" | "local-hybrid-rag";
    model: string;
    configured: boolean;
    retrievalMode?: "hybrid-bm25-vector" | "sparse-bm25";
    embeddingModel?: string;
    vectorizedChunks?: number;
    totalChunks?: number;
  } | null>(null);

  const loadAiConfig = useCallback(() => {
    fetch("/api/chat/config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setAiConfig(d);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAiConfig();
  }, [loadAiConfig]);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const autoAskedRef = useRef<string | null>(null);

  const sendQuestion = useCallback(
    async (text: string, options?: { forceNewSession?: boolean; regenerate?: boolean }) => {
      const q = text.trim();
      if (!q || sending) return;
      setSending(true);
      setChatError(null);
      if (!options?.regenerate) setInput("");

      const tempUserId = Date.now();
      if (!options?.regenerate) {
        const userMsg: ChatMessageRecord = {
          id: tempUserId,
          session_id: 0,
          role: "user",
          content: q,
          status: null,
          citations: [],
          followups: [],
          workflow: null,
          feedback: null,
          created_at: formatTimeNow(),
        };
        setMessages((prev) => (options?.forceNewSession ? [userMsg] : [...prev, userMsg]));
      }

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: q,
            regenerate: options?.regenerate ?? false,
          }),
        });

        let payload: {
          assistantMessage?: ChatMessageRecord;
          error?: string;
        } | null = null;
        try {
          payload = (await res.json()) as {
            assistantMessage?: ChatMessageRecord;
            error?: string;
          };
        } catch {
          payload = null;
        }

        if (!res.ok || !payload?.assistantMessage) {
          const errMsg =
            payload?.error ||
            `Máy chủ trả về lỗi HTTP ${res.status}. Vui lòng kiểm tra cấu hình hoặc thử lại.`;
          setChatError(errMsg);
          return;
        }

        const reply = payload.assistantMessage;
        setMessages((prev) => {
          if (options?.regenerate) {
            const lastAssistantIdx = [...prev]
              .reverse()
              .findIndex((m) => m.role === "assistant");
            if (lastAssistantIdx !== -1) {
              const targetIdx = prev.length - 1 - lastAssistantIdx;
              const next = [...prev];
              next[targetIdx] = reply;
              return next;
            }
          }
          return [...prev, reply];
        });

        loadAiConfig();
        void refreshStats();
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Không thể kết nối đến máy chủ Trợ lý AI.";
        setChatError(`Lỗi kết nối: ${msg}`);
      } finally {
        setSending(false);
      }
    },
    [loadAiConfig, refreshStats, sending]
  );

  useEffect(() => {
    if (initialQuery && autoAskedRef.current !== initialQuery) {
      autoAskedRef.current = initialQuery;
      void sendQuestion(initialQuery, { forceNewSession: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const handleResetChat = () => {
    setMessages([]);
    setInput("");
    setChatError(null);
  };

  const handleFeedback = async (messageId: number, val: "up" | "down") => {
    const target = messages.find((m) => m.id === messageId);
    const nextVal = target?.feedback === val ? null : val;
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, feedback: nextVal } : m))
    );
    if (messageId > 0) {
      await fetch("/api/chat/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, feedback: nextVal }),
      }).catch(() => {});
      void refreshStats();
    }
  };

  const handleCopy = async (messageId: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard permission errors in non-HTTPS contexts
    }
    setCopiedId(messageId);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const findPreviousUserQuery = (assistantIndex: number): string => {
    for (let i = assistantIndex - 1; i >= 0; i--) {
      if (messages[i].role === "user") return messages[i].content;
    }
    return "";
  };

  const toggleSourceKey = (key: string) => {
    setExpandedSources((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <AppShell
      title="Trợ lý AI Đoàn TN"
      badgeText="FIT-HCMUS RAG"
      fullWidth
      headerActions={
        <button
          type="button"
          onClick={handleResetChat}
          className="inline-flex items-center gap-1.5 rounded bg-primary px-3 py-1.5 font-label text-label-md text-on-primary hover:bg-youth-blue"
        >
          <span className="material-symbols-outlined text-[18px]">refresh</span>
          <span className="hidden sm:inline">Làm mới đoạn chat</span>
        </button>
      }
    >
      <div className="flex-1 flex flex-col justify-between min-h-0 bg-background">
        <div className="flex-1 max-w-3xl w-full mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg overflow-y-auto">
          {/* Grounding Notice + Active AI Provider */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-gutter-md py-2.5 font-body text-body-sm text-ink-2">
            <span className="flex items-center gap-2">
              <span
                className="material-symbols-outlined text-[18px] text-primary shrink-0"
                aria-hidden="true"
              >
                verified_user
              </span>
              <span>
                Trợ lý AI truy xuất trực tiếp từ Kho tri thức văn bản đã được Ban Điều hành kiểm duyệt &amp; đồng bộ RAG.
              </span>
            </span>
            {aiConfig && (
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <span
                  title={`Chế độ truy xuất: ${aiConfig.embeddingModel ?? "BM25"}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-soft text-primary font-mono text-mono-sm"
                >
                  {aiConfig.retrievalMode === "hybrid-bm25-vector"
                    ? `Hybrid BM25 + Vector · ${aiConfig.vectorizedChunks ?? 0}/${aiConfig.totalChunks ?? 0} chunks`
                    : `BM25 + HCMUS RAG · ${aiConfig.totalChunks ?? 0} chunks`}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-mono-sm ${
                    aiConfig.configured
                      ? "bg-success-soft text-success"
                      : "bg-surface-2 text-ink-2"
                  }`}
                >
                  {aiConfig.provider === "deepseek"
                    ? `DeepSeek · ${aiConfig.model}`
                    : aiConfig.provider === "gemini"
                      ? `Gemini · ${aiConfig.model}`
                      : "Local RAG (thêm DEEPSEEK_API_KEY để bật DeepSeek)"}
                </span>
              </div>
            )}
          </div>

          {messages.length === 0 && !sending && (
            <div className="rounded-lg border border-line bg-surface p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <div className="w-12 h-12 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[26px]">smart_toy</span>
              </div>
              <div className="max-w-md flex flex-col gap-1">
                <h2 className="font-headline text-headline-md text-ink">
                  Hỏi đáp nghiệp vụ &amp; văn bản Đoàn
                </h2>
                <p className="font-body text-body-md text-ink-2">
                  Mọi câu trả lời đều trích dẫn số hiệu văn bản, kèm các bước thực hiện, mẫu văn bản đính kèm và cán bộ phụ trách. Chọn một gợi ý bên dưới để bắt đầu:
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  "Muốn làm hồ sơ Đảng bộ / phát triển Đảng gồm những bước nào và cần mẫu gì?",
                  "Chi đoàn Khoa CNTT muốn tổ chức hoạt động cần nộp kế hoạch và liên hệ ai?",
                  "Mức đóng đoàn phí và phương án khóa 2025 hiện nay ra sao?",
                  "Làm thế nào để đạt danh hiệu Thanh niên tiên tiến làm theo lời Bác tại ĐH KHTN?",
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendQuestion(q)}
                    className="rounded-full border border-line bg-background px-3 py-1.5 font-body text-body-sm text-ink hover:border-primary hover:bg-primary-soft/30 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => {
            if (msg.role === "user") {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-xl bg-primary text-on-primary rounded-lg rounded-tr-sm px-4 py-3 font-body text-body-md shadow-sm">
                    {msg.content}
                  </div>
                </div>
              );
            }

            if (msg.status === "insufficient") {
              const userPrompt = findPreviousUserQuery(idx);
              return (
                <article
                  key={msg.id}
                  className="bg-surface border border-warning/40 rounded-lg p-gutter-md flex flex-col gap-gutter-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="w-7 h-7 rounded bg-warning-soft text-warning flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]">help</span>
                      </span>
                      <span className="font-title text-title-md text-ink">Trợ lý AI Đoàn TN</span>
                      <span className="px-2 py-0.5 rounded-full bg-warning-soft text-warning font-label text-label-sm">
                        Chưa đủ dữ liệu xác thực
                      </span>
                    </div>
                  </div>

                  <p className="font-body text-body-md text-ink">{msg.content}</p>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/inbox?title=${encodeURIComponent(userPrompt)}&description=${encodeURIComponent(
                        `Câu hỏi chuyển từ Trợ lý AI do chưa có văn bản quy định cụ thể: ${userPrompt}`
                      )}`}
                      className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:bg-youth-blue transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">inbox</span>
                      <span>Gửi câu hỏi đến Hộp thư thắc mắc</span>
                    </Link>
                  </div>

                  {msg.followups.length > 0 && (
                    <div className="border-t border-line pt-gutter-sm flex flex-col gap-2">
                      <span className="font-label text-label-sm text-ink-2">Gợi ý tiếp theo:</span>
                      <div className="flex flex-wrap gap-2">
                        {msg.followups.map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => void sendQuestion(f)}
                            className="rounded-full border border-line bg-background px-3 py-1 font-body text-body-sm text-ink hover:border-primary hover:bg-primary-soft/30"
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            }

            return (
              <article
                key={msg.id}
                className="bg-surface border border-line rounded-lg p-gutter-md flex flex-col gap-gutter-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-gutter-sm flex-wrap">
                    <span className="w-7 h-7 rounded bg-primary-soft text-primary flex items-center justify-center">
                      <span className="material-symbols-outlined text-[18px]">smart_toy</span>
                    </span>
                    <span className="font-title text-title-md text-ink">Trợ lý AI Đoàn TN</span>
                    <span className="px-2 py-0.5 rounded-full bg-success-soft text-success font-label text-label-sm">
                      Đã đối chiếu nguồn
                    </span>
                  </div>
                  <span className="font-mono text-mono-sm text-ink-2">{msg.created_at}</span>
                </div>

                {renderFormattedText(msg.content)}

                {msg.status === "verified" && msg.workflow && (
                  <WorkflowCard workflow={msg.workflow} />
                )}

                {msg.citations.length > 0 && (
                  <div className="border-t border-line pt-gutter-sm flex flex-col gap-2">
                    <span className="font-label text-label-sm uppercase tracking-wider text-ink-2">
                      Nguồn tham khảo
                    </span>
                    <div className="flex flex-col gap-2">
                      {msg.citations.map((cit) => {
                        const key = `${msg.id}-${cit.index}`;
                        const isOpen = Boolean(expandedSources[key]);
                        return (
                          <div
                            key={key}
                            className="rounded border border-line bg-background overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => toggleSourceKey(key)}
                              className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-surface-2/60 transition-colors"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span className="px-1.5 py-0.5 rounded bg-primary-soft text-primary font-mono text-mono-sm shrink-0">
                                  [{cit.index}]
                                </span>
                                <span className="font-title text-title-md text-ink truncate">
                                  {cit.documentTitle} ({cit.documentCode})
                                </span>
                              </span>
                              <span className="material-symbols-outlined text-[18px] text-ink-2 shrink-0">
                                {isOpen ? "expand_less" : "expand_more"}
                              </span>
                            </button>

                            {isOpen && (
                              <div className="border-t border-line px-3 py-2.5 bg-surface flex flex-col gap-2">
                                <div className="font-body text-body-sm text-ink-2">
                                  <strong className="text-ink">Mục trích dẫn:</strong>{" "}
                                  {cit.sectionLabel}
                                </div>
                                <p className="font-body text-body-sm text-ink leading-relaxed">
                                  {cit.excerpt}
                                </p>
                                <div className="flex items-center justify-between pt-1">
                                  <span className="font-mono text-mono-sm text-ink-2">
                                    {cit.issuer} · {cit.issuedDate}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setSourceModal(cit)}
                                    className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
                                  >
                                    <span>Xem văn bản gốc</span>
                                    <span className="material-symbols-outlined text-[15px]">
                                      open_in_new
                                    </span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Action Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-gutter-sm">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopy(msg.id, msg.content)}
                      className="inline-flex items-center gap-1 rounded px-2.5 py-1 font-label text-label-md text-ink-2 hover:bg-surface-2 hover:text-ink"
                    >
                      <span className="material-symbols-outlined text-[16px]">content_copy</span>
                      <span>{copiedId === msg.id ? "Đã sao chép" : "Sao chép"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleFeedback(msg.id, "up")}
                      aria-label="Hữu ích"
                      className={`inline-flex items-center justify-center rounded p-1.5 transition-colors ${
                        msg.feedback === "up"
                          ? "bg-primary-soft text-primary"
                          : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[17px]">thumb_up</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleFeedback(msg.id, "down")}
                      aria-label="Chưa chính xác"
                      className={`inline-flex items-center justify-center rounded p-1.5 transition-colors ${
                        msg.feedback === "down"
                          ? "bg-danger-soft text-danger"
                          : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[17px]">thumb_down</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => {
                      const prevQ = findPreviousUserQuery(idx);
                      if (prevQ) void sendQuestion(prevQ, { regenerate: true });
                    }}
                    className="inline-flex items-center gap-1 rounded px-2.5 py-1 font-label text-label-md text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]">refresh</span>
                    <span>Tạo lại</span>
                  </button>
                </div>

                {msg.followups.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {msg.followups.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => void sendQuestion(f)}
                        className="rounded-full border border-line bg-background px-3 py-1 font-body text-body-sm text-ink hover:border-primary hover:bg-primary-soft/30 transition-colors"
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}

          {sending && (
            <div className="bg-surface border border-line rounded-lg p-gutter-md flex items-center gap-3">
              <span className="w-7 h-7 rounded bg-primary-soft text-primary flex items-center justify-center animate-pulse">
                <span className="material-symbols-outlined text-[18px]">smart_toy</span>
              </span>
              <span className="font-body text-body-md text-ink-2">
                Đang đối chiếu Kho tri thức văn bản Đoàn...
              </span>
            </div>
          )}

          {chatError && (
            <div
              role="alert"
              className="rounded-lg border border-danger/40 bg-danger-soft px-gutter-md py-3 flex items-start justify-between gap-3 text-danger"
            >
              <div className="flex items-start gap-2 font-body text-body-sm">
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
                  error
                </span>
                <span>{chatError}</span>
              </div>
              <button
                type="button"
                onClick={() => setChatError(null)}
                className="font-label text-label-sm hover:underline shrink-0"
              >
                Đóng
              </button>
            </div>
          )}

          <div ref={threadEndRef} />
        </div>

        {/* Sticky Composer */}
        <div className="border-t border-line bg-surface px-gutter-lg py-gutter-md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="max-w-3xl mx-auto flex flex-col gap-2"
          >
            <div className="flex items-center gap-2">
              <input
                id="chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhập câu hỏi của bạn về Đảng bộ, Điều lệ, Đoàn phí, Thanh niên tiên tiến làm theo lời Bác..."
                className="flex-1 rounded border border-line bg-background px-4 py-2.5 font-body text-body-md text-ink placeholder:text-ink-2 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded bg-primary px-4 py-2.5 font-label text-label-lg text-on-primary hover:bg-youth-blue disabled:opacity-50 shrink-0 transition-colors"
              >
                <span>Gửi</span>
                <span className="material-symbols-outlined text-[18px]">send</span>
              </button>
            </div>
            <p className="font-body text-body-sm text-ink-2 text-center">
              Trợ lý AI hỗ trợ tra cứu thông tin. Vui lòng đối chiếu văn bản chính thức khi cần thiết.
            </p>
          </form>
        </div>
      </div>

      {/* Modal Xem văn bản gốc */}
      {sourceModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-lg border border-line bg-surface shadow-lg overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-start justify-between gap-4 border-b border-line px-gutter-lg py-gutter-md bg-surface-2/60">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded bg-primary-soft text-primary font-mono text-mono-sm">
                    {sourceModal.documentCode}
                  </span>
                  <span className="font-mono text-mono-sm text-ink-2">
                    {sourceModal.issuedDate}
                  </span>
                </div>
                <h3 className="font-title text-title-lg text-ink">
                  {sourceModal.documentTitle}
                </h3>
                <p className="font-body text-body-sm text-ink-2">{sourceModal.issuer}</p>
              </div>
              <button
                type="button"
                onClick={() => setSourceModal(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded text-ink-2 hover:bg-surface-2"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-gutter-lg whitespace-pre-line font-body text-body-md text-ink leading-relaxed">
              {sourceModal.fullContent}
            </div>
            <div className="border-t border-line px-gutter-lg py-gutter-md flex items-center justify-between">
              <a
                href={`/api/documents/${sourceModal.documentId}/download`}
                className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                <span>Tải file gốc</span>
              </a>
              <Link
                href="/knowledge"
                className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-youth-blue"
              >
                <span>Mở trong Kho tri thức</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function AssistantPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Trợ lý AI Đoàn TN" badgeText="FIT-HCMUS RAG">
          <div className="p-gutter-lg font-body text-body-md text-ink-2">
            Đang tải không gian Trợ lý AI...
          </div>
        </AppShell>
      }
    >
      <AssistantWorkspace />
    </Suspense>
  );
}
