"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { DashboardStats, PublicUser } from "@/lib/types";

interface AuthContextValue {
  user: PublicUser;
  authenticated: boolean;
  loading: boolean;
  stats: DashboardStats;
  refreshUser: () => Promise<void>;
  refreshStats: () => Promise<void>;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  logout: () => Promise<void>;
  quickLogin: (email: string, password: string) => Promise<boolean>;
}

const DEFAULT_USER: PublicUser = {
  id: 0,
  email: "an.nguyen@student.hcmus.edu.vn",
  student_id: "24120001",
  full_name: "Nguyễn Văn An",
  branch_name: "Chi đoàn KTTT2024",
  role: "member",
  position_title: "Đoàn viên",
  avatar_url: "/images/avatar-default.png",
  authenticated: false,
};

const DEFAULT_STATS: DashboardStats = {
  approvedDocuments: 10,
  totalDocuments: 12,
  pendingDocuments: 2,
  answeredQuestions: 2,
  citationAccuracy: 98,
  activeBranches: 18,
  satisfactionRate: 96.4,
  openTickets: 2,
  totalTickets: 3,
  redAddressesCount: 6,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

const DEMO_ACCOUNTS = [
  {
    label: "Đoàn viên",
    name: "Nguyễn Văn An",
    desc: "Chi đoàn KTTT2024",
    email: "an.nguyen@student.hcmus.edu.vn",
    pass: "doanvien2026",
    badgeClass: "bg-primary-soft text-on-primary-soft",
  },
  {
    label: "Cán bộ Chi đoàn",
    name: "Văn Quốc Thịnh",
    desc: "Phó Bí thư · Phó ban Điều hành",
    email: "thinh.van@fit.hcmus.edu.vn",
    pass: "canbo2026",
    badgeClass: "bg-warning-soft text-warning",
  },
  {
    label: "Ban Điều hành (Admin)",
    name: "Lương Trung Kiên",
    desc: "Bí thư Đoàn Khoa · Trưởng ban",
    email: "kien.luong@fit.hcmus.edu.vn",
    pass: "admin2026",
    badgeClass: "bg-success-soft text-success",
  },
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser>(DEFAULT_USER);
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>(DEFAULT_STATS);
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [branchName, setBranchName] = useState("Chi đoàn KTTT2024");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          user: PublicUser;
          authenticated: boolean;
        };
        setUser(data.user);
        setAuthenticated(data.authenticated);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as DashboardStats;
        setStats(data);
      }
    } catch {
      // bỏ qua lỗi mạng tạm thời
    }
  }, []);

  useEffect(() => {
    void refreshUser();
    void refreshStats();
  }, [refreshUser, refreshStats]);

  const quickLogin = useCallback(
    async (loginEmail: string, loginPass: string): Promise<boolean> => {
      setError("");
      setSubmitting(true);
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: loginEmail, password: loginPass }),
        });
        const data = (await res.json()) as { user?: PublicUser; error?: string };
        if (!res.ok || !data.user) {
          setError(data.error ?? "Đăng nhập thất bại.");
          return false;
        }
        setUser(data.user);
        setAuthenticated(true);
        setModalOpen(false);
        void refreshStats();
        return true;
      } catch {
        setError("Không thể kết nối máy chủ.");
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [refreshStats]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(DEFAULT_USER);
    setAuthenticated(false);
    setModalOpen(false);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (mode === "login") {
      await quickLogin(email, password);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          full_name: fullName,
          student_id: studentId,
          branch_name: branchName,
        }),
      });
      const data = (await res.json()) as { user?: PublicUser; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Đăng ký thất bại.");
        return;
      }
      setUser(data.user);
      setAuthenticated(true);
      setModalOpen(false);
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authenticated,
        loading,
        stats,
        refreshUser,
        refreshStats,
        openAuthModal: () => {
          setError("");
          setModalOpen(true);
        },
        closeAuthModal: () => setModalOpen(false),
        logout,
        quickLogin,
      }}
    >
      {children}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <div className="w-full max-w-lg rounded-lg border border-line bg-surface shadow-lg overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-gutter-lg py-gutter-md bg-surface-2/60">
              <div>
                <h2 id="auth-modal-title" className="font-title text-title-lg text-ink">
                  {authenticated ? "Thông tin tài khoản & Chuyển vai trò" : "Đăng nhập Sổ tay Đoàn viên"}
                </h2>
                <p className="font-body text-body-sm text-ink-2">
                  Đoàn TNCS Hồ Chí Minh · Khoa Công nghệ Thông tin
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng hộp thoại"
                className="inline-flex h-8 w-8 items-center justify-center rounded text-ink-2 hover:bg-surface-2 hover:text-ink"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-md max-h-[82vh] overflow-y-auto">
              {authenticated && (
                <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-background p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={user.avatar_url}
                      alt={user.full_name}
                      className="h-10 w-10 rounded-full object-cover border border-line"
                    />
                    <div className="min-w-0">
                      <div className="font-title text-title-md text-ink truncate">
                        {user.full_name}
                      </div>
                      <div className="font-body text-body-sm text-ink-2 truncate">
                        {user.position_title} · {user.branch_name}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="shrink-0 rounded border border-danger/30 bg-danger-soft px-3 py-1.5 font-label text-label-md text-danger hover:bg-danger hover:text-on-danger transition-colors"
                  >
                    Đăng xuất
                  </button>
                </div>
              )}

              {/* Quick Demo Switcher */}
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-sm uppercase tracking-wider text-ink-2">
                  Đăng nhập nhanh tài khoản mẫu theo Đề án
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={submitting}
                      onClick={() => void quickLogin(acc.email, acc.pass)}
                      className="flex items-center justify-between rounded border border-line bg-surface px-3 py-2 text-left hover:border-primary hover:bg-primary-soft/20 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-title text-title-md text-ink">
                            {acc.name}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 font-label text-label-sm ${acc.badgeClass}`}
                          >
                            {acc.label}
                          </span>
                        </div>
                        <div className="font-body text-body-sm text-ink-2 truncate">
                          {acc.desc} · <span className="font-mono text-mono-sm">{acc.email}</span>
                        </div>
                      </div>
                      <span className="material-symbols-outlined text-[18px] text-primary shrink-0">
                        login
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-line pt-gutter-md">
                <div className="mb-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError("");
                    }}
                    className={`rounded px-3 py-1.5 font-label text-label-md ${
                      mode === "login"
                        ? "bg-primary text-on-primary"
                        : "bg-surface-2 text-ink-2 hover:text-ink"
                    }`}
                  >
                    Đăng nhập bằng Email
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError("");
                    }}
                    className={`rounded px-3 py-1.5 font-label text-label-md ${
                      mode === "register"
                        ? "bg-primary text-on-primary"
                        : "bg-surface-2 text-ink-2 hover:text-ink"
                    }`}
                  >
                    Đăng ký Đoàn viên mới
                  </button>
                </div>

                <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
                  {mode === "register" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block font-label text-label-md text-ink">
                          Họ và tên
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="VD: Trần Minh Khoa"
                          className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-md text-ink focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-label text-label-md text-ink">
                          Mã số sinh viên
                        </label>
                        <input
                          type="text"
                          value={studentId}
                          onChange={(e) => setStudentId(e.target.value)}
                          placeholder="VD: 24120123"
                          className="w-full rounded border border-line bg-surface px-3 py-2 font-mono text-mono-md text-ink focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block font-label text-label-md text-ink">
                          Chi đoàn
                        </label>
                        <input
                          type="text"
                          value={branchName}
                          onChange={(e) => setBranchName(e.target.value)}
                          className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-md text-ink focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block font-label text-label-md text-ink">
                      Email trường / Đoàn Khoa
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ten.sv@student.hcmus.edu.vn"
                      className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-md text-ink focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-label text-label-md text-ink">
                      Mật khẩu
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu"
                      className="w-full rounded border border-line bg-surface px-3 py-2 font-body text-body-md text-ink focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {error && (
                    <div className="rounded border border-danger/30 bg-danger-soft px-3 py-2 font-body text-body-sm text-danger">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-lg text-on-primary hover:bg-youth-blue disabled:opacity-60 transition-colors"
                  >
                    {submitting
                      ? "Đang xử lý..."
                      : mode === "login"
                        ? "Đăng nhập"
                        : "Tạo tài khoản Đoàn viên"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}
