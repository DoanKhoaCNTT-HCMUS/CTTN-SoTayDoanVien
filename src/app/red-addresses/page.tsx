"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import type { RedAddressRecord, RedAddressTripRecord } from "@/lib/types";

const BADGE_FILTERS = ["all", "Lịch sử", "Di tích Quốc gia", "Văn hóa", "Đặc biệt"];

export default function RedAddressesPage() {
  const { user } = useAuth();
  const [places, setPlaces] = useState<RedAddressRecord[]>([]);
  const [trips, setTrips] = useState<RedAddressTripRecord[]>([]);
  const [badge, setBadge] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedPlace, setSelectedPlace] = useState<RedAddressRecord | null>(null);

  const [branchName, setBranchName] = useState(user.branch_name);
  const [contactName, setContactName] = useState(user.full_name);
  const [plannedDate, setPlannedDate] = useState("2026-12-27");
  const [participantCount, setParticipantCount] = useState(35);
  const [note, setNote] = useState("");
  const [tripMsg, setTripMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadPlaces = useCallback(async (b: string, q: string) => {
    const params = new URLSearchParams();
    if (b !== "all") params.set("badge", b);
    if (q.trim()) params.set("q", q.trim());
    const res = await fetch(`/api/red-addresses?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as {
        places: RedAddressRecord[];
        trips: RedAddressTripRecord[];
      };
      setPlaces(data.places);
      setTrips(data.trips);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPlaces(badge, search);
    }, 150);
    return () => clearTimeout(timer);
  }, [badge, search, loadPlaces]);

  useEffect(() => {
    setBranchName(user.branch_name);
    setContactName(user.full_name);
  }, [user.branch_name, user.full_name]);

  const handleBookTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlace) return;
    setTripMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/red-addresses/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address_id: selectedPlace.id,
          branch_name: branchName,
          contact_name: contactName,
          contact_email: user.email,
          planned_date: plannedDate,
          participant_count: participantCount,
          note,
        }),
      });
      const data = (await res.json()) as { trip?: RedAddressTripRecord; error?: string };
      if (!res.ok || !data.trip) {
        setTripMsg({ type: "err", text: data.error ?? "Không thể đăng ký chuyến đi." });
        return;
      }
      setTripMsg({
        type: "ok",
        text: `Đã ghi nhận kế hoạch hành trình về nguồn của ${data.trip.branch_name} đến ${selectedPlace.name}!`,
      });
      setNote("");
      await loadPlaces(badge, search);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Địa chỉ đỏ"
      subtitle="Khám phá các di tích lịch sử và văn hóa"
    >
      <div className="flex flex-col gap-gutter-xl">
        {/* Intro + Filter */}
        <section className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-ink">
              Hành trình về nguồn — Di tích lịch sử TP. Hồ Chí Minh
            </h1>
            <p className="font-body text-body-md text-ink-2">
              Gợi ý điểm đến giáo dục truyền thống dành cho sinh hoạt chuyên đề của các Chi đoàn Khoa CNTT.
            </p>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap gap-2">
              {BADGE_FILTERS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBadge(b)}
                  className={
                    badge === b
                      ? "px-3 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-md transition-colors"
                      : "px-3 py-1.5 rounded-full bg-surface border border-line text-ink-2 hover:text-ink font-label text-label-md transition-colors"
                  }
                >
                  {b === "all" ? "Tất cả địa điểm" : b}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-64">
              <span className="material-symbols-outlined text-[18px] text-ink-2 absolute left-3 top-2.5">
                search
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm di tích, quận..."
                className="w-full rounded border border-line bg-surface pl-9 pr-3 py-2 font-body text-body-sm text-ink focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </section>

        {/* Cards Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
          {places.map((place) => (
            <article
              key={place.id}
              className="bg-surface border border-line rounded-md overflow-hidden flex flex-col justify-between hover:border-primary transition-colors"
            >
              <div>
                <div className="relative h-52 bg-surface-2">
                  <img
                    src={place.image_url}
                    alt={place.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-surface text-ink font-label text-label-sm shadow-sm">
                    {place.badge}
                  </span>
                </div>
                <div className="p-gutter-md flex flex-col gap-2">
                  <h2 className="font-title text-title-lg text-ink">{place.name}</h2>
                  <p className="font-body text-body-sm text-ink-2">
                    {place.district} · Cách trường {place.distance_km} km
                  </p>
                  <p className="font-body text-body-sm text-ink-2">{place.summary}</p>
                </div>
              </div>

              <div className="px-gutter-md py-3 border-t border-line flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-success-soft text-success font-label text-label-sm">
                    {place.ticket_info}
                  </span>
                  <span className="font-mono text-mono-sm text-ink-2">
                    {place.visit_count} lượt Chi đoàn
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTripMsg(null);
                    setSelectedPlace(place);
                  }}
                  className="font-label text-label-lg text-primary hover:underline"
                >
                  Xem chi tiết
                </button>
              </div>
            </article>
          ))}
        </section>

        {/* Registered Branch Trips */}
        {trips.length > 0 && (
          <section className="bg-surface border border-line rounded-md p-gutter-md flex flex-col gap-3">
            <h2 className="font-title text-title-lg text-ink">
              Lịch trình Hành trình về nguồn các Chi đoàn đã đăng ký
            </h2>
            <div className="divide-y divide-line">
              {trips.map((tr) => (
                <div
                  key={tr.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-title text-title-md text-ink">
                      {tr.branch_name} → {tr.address_name}
                    </div>
                    <div className="font-body text-body-sm text-ink-2">
                      Phụ trách: {tr.contact_name} · Dự kiến {tr.participant_count} đoàn viên
                    </div>
                  </div>
                  <span className="font-mono text-mono-sm px-2.5 py-1 rounded-full bg-primary-soft text-primary self-start sm:self-center">
                    Ngày {tr.planned_date}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Place Detail & Booking Modal */}
      {selectedPlace && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-lg border border-line bg-surface shadow-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="relative h-48 bg-surface-2 shrink-0">
              <img
                src={selectedPlace.image_url}
                alt={selectedPlace.name}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedPlace(null)}
                aria-label="Đóng"
                className="absolute top-3 right-3 h-8 w-8 rounded-full bg-surface text-ink flex items-center justify-center shadow"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-soft text-primary font-label text-label-sm">
                    {selectedPlace.badge}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-success-soft text-success font-label text-label-sm">
                    {selectedPlace.ticket_info}
                  </span>
                </div>
                <h3 className="font-headline text-headline-md text-ink">
                  {selectedPlace.name}
                </h3>
                <p className="font-body text-body-sm text-ink-2">
                  {selectedPlace.address} · Giờ mở cửa: {selectedPlace.opening_hours}
                </p>
              </div>

              <p className="font-body text-body-md text-ink leading-relaxed">
                {selectedPlace.history_detail}
              </p>

              <div className="rounded-md border border-line bg-background p-3">
                <div className="font-label text-label-sm uppercase text-primary mb-1">
                  Gợi ý sinh hoạt chuyên đề cho Chi đoàn
                </div>
                <p className="font-body text-body-sm text-ink">
                  {selectedPlace.suggested_activity}
                </p>
              </div>

              <form
                onSubmit={(e) => void handleBookTrip(e)}
                className="border-t border-line pt-gutter-md flex flex-col gap-3"
              >
                <h4 className="font-title text-title-md text-ink">
                  Đăng ký Hành trình về nguồn cho Chi đoàn
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-label text-label-sm text-ink-2">
                      Tên Chi đoàn
                    </label>
                    <input
                      type="text"
                      required
                      value={branchName}
                      onChange={(e) => setBranchName(e.target.value)}
                      className="w-full rounded border border-line bg-surface px-3 py-1.5 font-body text-body-sm text-ink"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-label text-label-sm text-ink-2">
                      Cán bộ phụ trách
                    </label>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="w-full rounded border border-line bg-surface px-3 py-1.5 font-body text-body-sm text-ink"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-label text-label-sm text-ink-2">
                      Ngày dự kiến
                    </label>
                    <input
                      type="date"
                      required
                      value={plannedDate}
                      onChange={(e) => setPlannedDate(e.target.value)}
                      className="w-full rounded border border-line bg-surface px-3 py-1.5 font-mono text-mono-sm text-ink"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-label text-label-sm text-ink-2">
                      Số lượng đoàn viên
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={participantCount}
                      onChange={(e) => setParticipantCount(Number(e.target.value))}
                      className="w-full rounded border border-line bg-surface px-3 py-1.5 font-mono text-mono-sm text-ink"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ghi chú thêm (hỗ trợ thuyết minh viên, lễ kết nạp Đoàn viên...)"
                  className="w-full rounded border border-line bg-surface px-3 py-1.5 font-body text-body-sm text-ink"
                />

                {tripMsg && (
                  <div
                    className={`rounded border px-3 py-2 font-body text-body-sm ${
                      tripMsg.type === "ok"
                        ? "border-success/30 bg-success-soft text-success"
                        : "border-danger/30 bg-danger-soft text-danger"
                    }`}
                  >
                    {tripMsg.text}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-youth-blue disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[18px]">event_available</span>
                    <span>{submitting ? "Đang lưu..." : "Đăng ký hành trình"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
