"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";

interface AppShellProps {
  title: string;
  subtitle?: string;
  badgeText?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  fullWidth?: boolean;
}

export function AppShell({
  title,
  subtitle,
  badgeText,
  headerActions,
  children,
  fullWidth = false,
}: AppShellProps) {
  const pathname = usePathname();
  const { user, authenticated, stats, openAuthModal } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const firstName = user.full_name.trim().split(/\s+/).pop() || user.full_name;
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const navLinkClass = (active: boolean) =>
    active
      ? "flex items-center justify-between px-2.5 py-2 rounded bg-surface text-primary font-label text-label-lg shadow-sm"
      : "flex items-center justify-between px-2.5 py-2 rounded text-on-primary hover:bg-youth-blue font-label text-label-lg transition-colors duration-state-change";

  return (
    <div className="min-h-screen flex bg-background">
      {/* Mobile Drawer Backdrop */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 bg-ink/40 z-30 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation — chuẩn Stitch Design System */}
      <aside
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-40 w-64 min-h-screen bg-primary text-on-primary border-r border-youth-blue flex flex-col justify-between transform transition-transform duration-surface-enter ease-surface-enter lg:translate-x-0 lg:static shrink-0 ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-gutter-md flex flex-col gap-gutter-lg">
          {/* Brand Header */}
          <Link
            href="/"
            onClick={() => setDrawerOpen(false)}
            className="flex items-center gap-gutter-sm px-2 py-1 rounded hover:bg-youth-blue/50 transition-colors"
          >
            <div className="w-9 h-9 rounded bg-surface text-primary flex items-center justify-center shrink-0 relative">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                auto_stories
              </span>
              <span
                className="w-2.5 h-2.5 rounded-full bg-youth-red absolute -top-0.5 -right-0.5 ring-2 ring-primary"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <div className="font-title text-title-md text-on-primary leading-tight">
                Đoàn TN - KHTN
              </div>
              <div className="font-body text-body-sm text-primary-soft truncate">
                Khoa Công nghệ Thông tin
              </div>
            </div>
          </Link>

          {/* Navigation Groups */}
          <nav aria-label="Điều hướng chính" className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-1">
              <div className="px-2.5 pb-1 font-label text-label-sm text-primary-soft uppercase tracking-wider">
                Hệ thống
              </div>
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className={navLinkClass(isActive("/"))}
              >
                <span className="flex items-center gap-gutter-sm">
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      isActive("/") ? "text-primary" : ""
                    }`}
                    aria-hidden="true"
                  >
                    home
                  </span>
                  <span>Trang chủ</span>
                </span>
              </Link>
              <Link
                href="/assistant"
                onClick={() => setDrawerOpen(false)}
                className={navLinkClass(isActive("/assistant"))}
              >
                <span className="flex items-center gap-gutter-sm">
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      isActive("/assistant") ? "text-primary" : ""
                    }`}
                    aria-hidden="true"
                  >
                    smart_toy
                  </span>
                  <span>Trợ lý AI</span>
                </span>
                <span
                  role="status"
                  className="inline-flex items-center px-2 py-0.5 rounded-full bg-youth-red text-on-youth-red font-label text-label-sm"
                >
                  RAG
                </span>
              </Link>
            </div>

            <div className="flex flex-col gap-1">
              <div className="px-2.5 pb-1 font-label text-label-sm text-primary-soft uppercase tracking-wider">
                Khám phá
              </div>
              <Link
                href="/knowledge"
                onClick={() => setDrawerOpen(false)}
                className={navLinkClass(isActive("/knowledge"))}
              >
                <span className="flex items-center gap-gutter-sm">
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      isActive("/knowledge") ? "text-primary" : ""
                    }`}
                    aria-hidden="true"
                  >
                    menu_book
                  </span>
                  <span>Kho tri thức</span>
                </span>
                <span
                  role="status"
                  className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full font-mono text-mono-sm tabular-nums ${
                    isActive("/knowledge")
                      ? "bg-primary-soft text-primary"
                      : "bg-youth-blue text-on-youth-blue"
                  }`}
                >
                  {stats.approvedDocuments}
                </span>
              </Link>

              <Link
                href="/branch"
                onClick={() => setDrawerOpen(false)}
                className={navLinkClass(isActive("/branch"))}
              >
                <span className="flex items-center gap-gutter-sm">
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      isActive("/branch") ? "text-primary" : ""
                    }`}
                    aria-hidden="true"
                  >
                    groups
                  </span>
                  <span>Góc Chi đoàn</span>
                </span>
              </Link>

              <Link
                href="/inbox"
                onClick={() => setDrawerOpen(false)}
                className={navLinkClass(isActive("/inbox"))}
              >
                <span className="flex items-center gap-gutter-sm">
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      isActive("/inbox") ? "text-primary" : ""
                    }`}
                    aria-hidden="true"
                  >
                    inbox
                  </span>
                  <span>Hộp thư thắc mắc</span>
                </span>
                <span
                  role="status"
                  className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full font-mono text-mono-sm tabular-nums ${
                    isActive("/inbox")
                      ? "bg-primary-soft text-primary"
                      : "bg-youth-blue text-on-youth-blue"
                  }`}
                >
                  {stats.openTickets}
                </span>
              </Link>

              <Link
                href="/red-addresses"
                onClick={() => setDrawerOpen(false)}
                className={navLinkClass(isActive("/red-addresses"))}
              >
                <span className="flex items-center gap-gutter-sm">
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      isActive("/red-addresses") ? "text-primary" : ""
                    }`}
                    aria-hidden="true"
                  >
                    location_on
                  </span>
                  <span>Địa chỉ đỏ</span>
                </span>
                <span
                  role="status"
                  className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full font-mono text-mono-sm tabular-nums ${
                    isActive("/red-addresses")
                      ? "bg-primary-soft text-primary"
                      : "bg-youth-blue text-on-youth-blue"
                  }`}
                >
                  {stats.redAddressesCount}
                </span>
              </Link>
            </div>
          </nav>
        </div>

        {/* Bottom User & Admin Link */}
        <div className="p-gutter-md border-t border-youth-blue flex flex-col gap-gutter-sm">
          <Link
            href="/admin"
            onClick={() => setDrawerOpen(false)}
            className={`flex items-center gap-gutter-sm px-2.5 py-2 rounded font-label text-label-md transition-colors duration-state-change ${
              isActive("/admin")
                ? "bg-surface text-primary shadow-sm"
                : "text-on-primary hover:bg-youth-blue"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              admin_panel_settings
            </span>
            <span>Bảng điều khiển quản trị</span>
          </Link>

          <button
            type="button"
            onClick={openAuthModal}
            className="flex items-center justify-between gap-gutter-sm px-2.5 py-2 rounded bg-youth-blue/80 hover:bg-youth-blue text-left transition-colors"
          >
            <div className="flex items-center gap-gutter-sm min-w-0">
              <img
                src={user.avatar_url}
                alt={user.full_name}
                className="w-8 h-8 rounded-full object-cover border border-primary-soft shrink-0"
              />
              <div className="min-w-0">
                <div className="font-title text-title-md text-on-primary truncate">
                  {user.full_name}
                </div>
                <div className="font-body text-body-sm text-primary-soft truncate">
                  {authenticated ? user.position_title : `${user.branch_name} (Khách)`}
                </div>
              </div>
            </div>
            <span className="material-symbols-outlined text-[18px] text-primary-soft shrink-0">
              swap_horiz
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top App Bar */}
        <header className="h-16 bg-surface border-b border-line px-gutter-lg flex items-center justify-between sticky top-0 z-20 gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded text-ink-2 hover:bg-surface-2 hover:text-ink shrink-0"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                menu
              </span>
            </button>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span className="font-title text-title-lg text-ink truncate">{title}</span>
                {badgeText && (
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-surface-2 text-ink-2 font-mono text-mono-sm shrink-0">
                    {badgeText}
                  </span>
                )}
              </div>
              {subtitle && (
                <span className="font-body text-body-sm text-ink-2 truncate hidden sm:block">
                  {subtitle}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={openAuthModal}
              className="flex items-center gap-gutter-sm rounded-full py-1 pl-2 pr-1 hover:bg-surface-2 transition-colors"
              title="Tài khoản / Chuyển vai trò"
            >
              <span className="font-body text-body-sm text-ink-2 hidden sm:inline">
                Xin chào, <strong className="font-semibold text-ink">{firstName}</strong>
              </span>
              <img
                src={user.avatar_url}
                alt={`Ảnh đại diện ${user.full_name}`}
                className="w-8 h-8 rounded-full object-cover border border-line"
              />
            </button>
          </div>
        </header>

        {fullWidth ? (
          children
        ) : (
          <main className="flex-1 px-gutter-lg py-gutter-xl max-w-5xl w-full mx-auto flex flex-col gap-gutter-lg">
            {children}
          </main>
        )}
      </div>
    </div>
  );
}
