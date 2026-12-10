"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock3, Database, Plus, RefreshCw, Search, X, Zap } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatMarketUpdatedAt } from "@/lib/markets/client";
import { formatMarketName } from "@/lib/markets/format";
import { useMarketsQuery } from "@/lib/markets/useMarketsQuery";

const WA_NUMBER = "6285119341538";
const APP_LINKS = [{ name: "Angka Pro", href: "https://angkapro.online", Icon: Zap }];

export default function DashboardPage() {
  const [search, setSearch] = useState("");
  const { data: markets = [], isPending, error, refetch, isFetching } = useMarketsQuery();

  const requestMarketUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    "Halo, saya ingin request penambahan pasaran.",
  )}`;

  const latestMarketUpdate = useMemo(() => {
    const times = markets
      .map((m) => new Date(m.updated_at || 0).getTime())
      .filter((t) => Number.isFinite(t) && t > 0);
    return times.length ? new Date(Math.max(...times)).toISOString() : null;
  }, [markets]);

  const filteredMarkets = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return markets;
    return markets.filter(
      (m) => m.id.toLowerCase().includes(q) || (m.name && m.name.toLowerCase().includes(q)),
    );
  }, [markets, search]);

  // Desktop: tekan "/" untuk langsung fokus ke pencarian pasaran.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/") return;
      if (!window.matchMedia("(min-width: 1024px)").matches) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      )
        return;
      event.preventDefault();
      document.getElementById("home-market-search")?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const errorMessage = error instanceof Error ? error.message : "";
  const showInitialSkeleton = isPending && markets.length === 0;

  return (
    <div className="animate-fade-in lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)] lg:gap-x-6">
      <div className="depth-1 mb-4 rounded-3xl border p-3 lg:col-start-2 lg:row-start-1">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wide text-accent">
              <Clock3 size={14} />
              <span className="truncate">Update {formatMarketUpdatedAt(latestMarketUpdate)}</span>
            </div>
            <p className="mt-1 text-xs font-semibold text-text-muted">
              {markets.length} pasaran tersedia{search ? ` · ${filteredMarkets.length} cocok` : ""}
            </p>
          </div>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="pressable depth-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border text-text-muted hover:border-border hover:bg-white/[0.07] disabled:opacity-50"
            aria-label="Refresh data pasaran"
          >
            <RefreshCw size={18} className={isFetching ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="animate-fade-in mb-4 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-center text-xs font-bold text-danger lg:col-span-2">
          {errorMessage}
        </div>
      )}

      <div className="relative mb-4 lg:col-start-1 lg:row-start-1 lg:self-center">
        <Search
          size={20}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-soft"
        />
        <Input
          id="home-market-search"
          type="text"
          placeholder="Cari pasaran…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-14 rounded-3xl pl-12 pr-12 font-bold transition-colors focus:border-border-strong"
        />
        {search ? (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="pressable absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-text-soft hover:bg-white/[0.07] hover:text-text"
            aria-label="Hapus pencarian"
          >
            <X size={18} />
          </button>
        ) : null}
        <p className="mt-2 hidden text-xs text-text-soft lg:block">
          Tekan <kbd className="rounded border border-border-soft bg-white/[0.04] px-1.5 py-0.5 font-sans font-bold">/</kbd> untuk
          mencari pasaran.
        </p>
      </div>

      <div className="grid min-h-[calc(100svh-21rem)] grid-cols-2 content-start gap-3 pb-6 sm:grid-cols-3 lg:col-span-2 lg:grid-cols-4 lg:gap-3 xl:grid-cols-5 2xl:grid-cols-6">
        {showInitialSkeleton ? (
          Array.from({ length: 14 }).map((_, i) => (
            <Skeleton key={i} className="h-[110px] rounded-3xl" />
          ))
        ) : (
          <>
            {filteredMarkets.map((m) => (
              <Link
                key={m.id}
                data-desktop-reveal="rise"
                data-motion-key={m.lastResult}
                href={`/analyze/${encodeURIComponent(m.id)}`}
                prefetch={false}
                className="desktop-hover-card pressable depth-1 flex h-[112px] flex-col overflow-hidden rounded-3xl border text-center hover:border-border hover:bg-surface-2 lg:h-28"
              >
                <div className="depth-2 flex min-h-[48px] items-center justify-center border-b border-border-soft px-3">
                  <span className="display line-clamp-2 text-[12px] leading-4 text-text lg:text-sm lg:leading-5">
                    {formatMarketName(m.name, m.id)}
                  </span>
                </div>
                <div className="flex flex-1 items-center justify-center">
                  <span className="num text-2xl font-black tracking-[0.08em] text-accent">
                    {m.lastResult || "----"}
                  </span>
                </div>
                <div className="hidden truncate border-t border-border-soft px-3 py-1.5 text-[11px] font-semibold text-text-soft lg:block">
                  Update {formatMarketUpdatedAt(m.updated_at || null)}
                </div>
              </Link>
            ))}

            <a
              href={requestMarketUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pressable depth-2 flex h-[112px] flex-col items-center justify-center rounded-3xl border border-dashed text-center hover:border-border hover:bg-surface lg:h-28"
              aria-label="Request penambahan pasaran via WhatsApp"
            >
              <div className="depth-3 flex h-10 w-10 items-center justify-center rounded-2xl border text-primary-soft">
                <Plus size={22} strokeWidth={3} />
              </div>
              <span className="display mt-2 block text-[11px] text-text">Request Pasaran</span>
              <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-text-soft">
                Hubungi Admin
              </span>
            </a>

            {filteredMarkets.length === 0 && (
              <div className="animate-fade-in depth-1 col-span-full rounded-3xl border border-dashed py-12 text-center">
                <Database className="mx-auto mb-3 text-text-soft" />
                <p className="text-xs uppercase tracking-wide text-text-muted">
                  Pasaran tidak ditemukan
                </p>
              </div>
            )}
          </>
        )}
      </div>

      <CrossAppBanner />
    </div>
  );
}

function CrossAppBanner() {
  return (
    <section
      className="mb-4 flex min-h-11 items-center justify-between gap-2 rounded-2xl border border-border-soft bg-white/[0.035] px-3 py-2 lg:col-span-2"
      aria-label="Tools tambahan"
    >
      <span className="shrink-0 text-[10px] font-black uppercase tracking-[0.14em] text-text-soft">
        Tools tambahan
      </span>
      <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5">
        {APP_LINKS.map((app) => {
          const { Icon } = app;
          return (
            <a
              key={app.name}
              href={app.href}
              target="_blank"
              rel="noopener noreferrer"
              className="pressable inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1.5 text-[11px] font-black leading-none text-primary-soft hover:border-primary/35"
            >
              <Icon size={13} strokeWidth={2.1} />
              {app.name}
            </a>
          );
        })}
      </div>
    </section>
  );
}
