"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { BarChart3, Coins, House, ScanSearch, Search, Share2 } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import {
  MARKETS_GC_TIME,
  MARKETS_QUERY_KEY,
  MARKETS_STALE_TIME,
  fetchMarkets,
  formatMarketUpdatedAt,
} from "@/lib/markets/client";
import { formatMarketName } from "@/lib/markets/format";

const UTAMA_ITEMS = [
  { href: "/", label: "Pasaran & Analisa", Icon: House },
  { href: "/pantauan-rekap", label: "Statistik", Icon: BarChart3 },
];
const SCAN_ITEM = { href: "/scan", label: "Scan Angka", Icon: ScanSearch };
const SCAN_SUBITEMS = [
  { href: "/scan", label: "Scan Tunggal", view: "" },
  { href: "/scan?view=adaptive", label: "Adaptive", view: "adaptive" },
  { href: "/scan/batch", label: "Batch Scan", view: "batch" },
];
const LAINNYA_ITEMS = [
  { href: "/rekomendasi", label: "Invest", Icon: Coins },
  { href: "/share-prediksi", label: "Share Prediksi", Icon: Share2 },
];

const itemClass = (active: boolean) =>
  `flex min-h-11 items-center gap-3 rounded-xl border px-3 text-sm font-semibold transition-colors ${active ? "border-primary/35 bg-primary/15 text-primary-soft" : "border-transparent text-text-muted hover:border-border-soft hover:bg-white/[0.05] hover:text-text"}`;

export function DesktopSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  // Baca ?view= untuk state aktif sub-menu Scan tanpa useSearchParams
  // (sidebar berada di luar boundary Suspense halaman Scan).
  // Navigasi <Link> Next memakai pushState (tidak memicu popstate), jadi
  // subscribe juga membungkus pushState/replaceState agar snapshot segar.
  const viewParam = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("popstate", onStoreChange);
      const history = window.history;
      const originalPushState = history.pushState.bind(history);
      const originalReplaceState = history.replaceState.bind(history);
      history.pushState = (...args: Parameters<History["pushState"]>) => {
        originalPushState(...args);
        onStoreChange();
      };
      history.replaceState = (...args: Parameters<History["replaceState"]>) => {
        originalReplaceState(...args);
        onStoreChange();
      };
      return () => {
        window.removeEventListener("popstate", onStoreChange);
        history.pushState = originalPushState;
        history.replaceState = originalReplaceState;
      };
    },
    () => new URLSearchParams(window.location.search).get("view") || "",
    () => "",
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Query markets hanya di desktop (sidebar tidak terlihat di mobile,
  // dan cache-nya berbagi key yang sama dengan halaman lain).
  const { data: markets = [] } = useQuery({
    queryKey: MARKETS_QUERY_KEY,
    queryFn: fetchMarkets,
    staleTime: MARKETS_STALE_TIME,
    gcTime: MARKETS_GC_TIME,
    placeholderData: keepPreviousData,
    refetchOnMount: true,
    refetchOnReconnect: true,
    enabled: isDesktop,
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        if (!window.matchMedia("(min-width: 1024px)").matches) return;
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return markets
      .filter(
        (m) =>
          m.id.toLowerCase().includes(q) ||
          (m.name && m.name.toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [markets, query]);

  const latestUpdate = useMemo(() => {
    const times = markets
      .map((m) => new Date(m.updated_at || 0).getTime())
      .filter((t) => Number.isFinite(t) && t > 0);
    return times.length ? new Date(Math.max(...times)).toISOString() : null;
  }, [markets]);

  const goMarket = (id: string) => {
    setQuery("");
    setFocused(false);
    router.push(`/analyze/${encodeURIComponent(id)}`);
  };

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/" || pathname.startsWith("/analyze/")
      : pathname === href ||
        pathname.startsWith(`${href}/`) ||
        (href === "/rekomendasi" && pathname === "/invest");

  const scanViewActive = (view: string) => {
    if (view === "batch") return pathname.startsWith("/scan/batch");
    if (pathname !== "/scan") return false;
    return view === "adaptive" ? viewParam === "adaptive" : viewParam !== "adaptive";
  };

  const renderItem = ({ href, label, Icon }: { href: string; label: string; Icon: typeof House }) => (
    <Link
      key={href + label}
      href={href}
      prefetch={false}
      aria-current={isActive(href) ? "page" : undefined}
      className={itemClass(isActive(href))}
    >
      <Icon size={19} className="shrink-0" />
      {label}
    </Link>
  );

  return (
    <aside className="desktop-sidebar sticky top-6 z-20 hidden h-[calc(100dvh-3rem)] w-56 shrink-0 flex-col overflow-y-auto rounded-2xl border border-border-soft bg-surface/70 p-4 lg:flex xl:w-60">
      <Link
        href="/"
        className="mb-5 flex items-center gap-3 rounded-xl px-1 py-2"
        aria-label="Analisa Angka — beranda"
      >
        <Logo className="h-10 w-10 shrink-0" />
        <span className="display text-sm leading-5 text-text">
          ANALISA
          <br />
          ANGKA
        </span>
      </Link>

      <div className="relative mb-6">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-soft"
        />
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results.length > 0) goMarket(results[0].id);
            if (e.key === "Escape") {
              setQuery("");
              e.currentTarget.blur();
            }
          }}
          placeholder="Cari pasaran…"
          aria-label="Cari pasaran (Ctrl+K)"
          className="h-11 w-full rounded-xl border border-border-soft bg-bg-deep/60 pl-9 pr-12 text-sm text-text outline-none transition-colors placeholder:text-text-soft focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-border-soft bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-bold text-text-soft xl:block">
          Ctrl K
        </kbd>
        {focused && query.trim() ? (
          <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-border-soft bg-bg-deep shadow-2xl">
            {results.length ? (
              results.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    goMarket(m.id);
                  }}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-white/[0.06]"
                >
                  <span className="min-w-0 truncate text-sm font-semibold text-text">
                    {formatMarketName(m.name, m.id)}
                  </span>
                  <span className="num shrink-0 text-sm font-bold text-accent">
                    {m.lastResult || "----"}
                  </span>
                </button>
              ))
            ) : (
              <p className="px-3 py-2.5 text-sm text-text-soft">Pasaran tidak ditemukan</p>
            )}
          </div>
        ) : null}
      </div>

      <nav className="space-y-5" aria-label="Navigasi utama">
        <div>
          <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-widest text-text-soft">
            Menu utama
          </p>
          <div className="space-y-1">{UTAMA_ITEMS.map(renderItem)}</div>
        </div>

        <div>
          <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-widest text-text-soft">
            Alat analisa
          </p>
          <div className="space-y-1">
            <Link
              href={SCAN_ITEM.href}
              prefetch={false}
              aria-current={scanViewActive("") ? "page" : undefined}
              className={itemClass(isActive(SCAN_ITEM.href))}
            >
              <ScanSearch size={19} className="shrink-0" />
              {SCAN_ITEM.label}
            </Link>
            <div className="ml-6 space-y-0.5 border-l border-border-soft pl-3">
              {SCAN_SUBITEMS.map((sub) => (
                <Link
                  key={sub.label}
                  href={sub.href}
                  prefetch={false}
                  aria-current={scanViewActive(sub.view) ? "page" : undefined}
                  className={`block rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition-colors ${scanViewActive(sub.view) ? "bg-primary/15 text-primary-soft" : "text-text-soft hover:bg-white/[0.05] hover:text-text"}`}
                >
                  {sub.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div>
          <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-widest text-text-soft">
            Invest &amp; bagikan
          </p>
          <div className="space-y-1">{LAINNYA_ITEMS.map(renderItem)}</div>
        </div>
      </nav>

      <div className="mt-auto border-t border-border-soft px-2 pt-4">
        <p className="text-xs leading-5 text-text-soft">
          Terakhir update market
          <br />
          <span className="font-semibold text-text-muted">
            {formatMarketUpdatedAt(latestUpdate)}
          </span>
        </p>
        <p className="mt-2 hidden text-[11px] leading-4 text-text-faint xl:block">
          Tekan Ctrl+K dari mana saja untuk cari pasaran.
        </p>
      </div>
    </aside>
  );
}
