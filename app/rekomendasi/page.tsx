"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Box,
  Check,
  ClipboardCopy,
  Coins,
  Eye,
  MoveHorizontal,
  PanelLeft,
  PanelRight,
  RefreshCw,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import { PageTopBar } from "@/components/layout/PageTopBar";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatMarketName } from "@/lib/markets/format";

type Pair = "depan" | "tengah" | "belakang" | "3d";

type InvestFilter = {
  kind: string;
  param: number;
  pair?: "tengah" | "belakang";
  position?: "kop" | "kepala" | "ekor";
};

type InvestCombo = {
  id: string;
  label: string;
  expectedLines: number;
  cachedLineCount?: number;
  hitRate: number;
  avgWins15: number;
  avgWinsLast5?: number;
  maxLossStreak?: number;
  avgScore: number;
  recommendationScore?: number;
  recommendationStatus?: string;
  riskNote?: string;
  filters: InvestFilter[];
};

type InvestTopCombo = {
  pair: Pair;
  pairLabel: string;
  combo: InvestCombo;
};

type InvestMarketOverview = {
  marketId: string;
  marketName: string;
  hasAny: boolean;
  totalCombos: number;
  bestWins15: number;
  bestScore: number;
  topCombos: InvestTopCombo[];
};

type InvestOverviewResponse = {
  markets: InvestMarketOverview[];
  error?: string;
};

type InvestRow = {
  marketId: string;
  marketName: string;
  pair: Pair;
  pairLabel: string;
  combo: InvestCombo;
};

type AngkaState = {
  loading?: boolean;
  generated?: boolean;
  copied?: boolean;
  copyError?: string;
  error?: string;
  lines?: string[];
  latestResult?: string;
};

const PAIR_OPTIONS: Array<{ key: Pair; label: string; short: string; Icon: LucideIcon }> = [
  { key: "depan", label: "2D Depan", short: "Depan", Icon: PanelLeft },
  { key: "tengah", label: "2D Tengah", short: "Tengah", Icon: MoveHorizontal },
  { key: "belakang", label: "2D Belakang", short: "Belakang", Icon: PanelRight },
  { key: "3d", label: "3D", short: "3D", Icon: Box },
];

function rowKey(row: InvestRow) {
  return `${row.marketId}:${row.pair}:${row.combo.id}`;
}

function formatWins15(value: number) {
  if (!Number.isFinite(value)) return "0";
  return value % 1 === 0 ? String(value) : value.toFixed(1);
}

function lineCountOf(combo: InvestCombo) {
  return Number(combo.cachedLineCount || combo.expectedLines || 0);
}

function lineText(lines: string[] = []) {
  return lines.join("*");
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Continue to the legacy fallback below.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  textarea.style.fontSize = "16px";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  const copied = document.execCommand("copy");
  document.body.removeChild(textarea);
  if (!copied) throw new Error("Clipboard tidak tersedia.");
}

function shortComboLabel(value: string) {
  return value
    .replace(/Mati Kepala/g, "OFF KPL")
    .replace(/Mati Ekor/g, "OFF EKR")
    .replace(/Shio Mati/g, "OFF Shio")
    .replace(/Jumlah Mati/g, "OFF Jumlah")
    .replace(/Ganjil\/Genap/g, "Ganjil Genap")
    .replace(/Besar\/Kecil/g, "Besar Kecil")
    .replace(/\s+/g, " ")
    .trim();
}

function bestRowForPair(market: InvestMarketOverview, pair: Pair): InvestRow | null {
  const item = market.topCombos.find((combo) => combo.pair === pair);
  if (!item?.combo) return null;
  return {
    marketId: market.marketId,
    marketName: formatMarketName(market.marketName, market.marketId),
    pair,
    pairLabel: item.pairLabel,
    combo: item.combo,
  };
}

async function fetchInvestOverview(): Promise<InvestOverviewResponse> {
  const response = await fetch("/api/invest");
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || "Gagal memuat rekomendasi invest.");
  return json as InvestOverviewResponse;
}

async function fetchAngkaJadi(row: InvestRow) {
  const endpoint = row.pair === "3d" ? "/api/invest/angka-jadi-3d" : "/api/invest/angka-jadi";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      marketId: row.marketId,
      pair: row.pair,
      filters: row.combo.filters,
    }),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok || !json.success) {
    throw new Error(json.error || "Angka jadi belum bisa ditampilkan.");
  }
  return {
    lines: Array.isArray(json.lines) ? (json.lines as string[]) : [],
    latestResult: String(json.latest_result || "----"),
  };
}

export default function RekomendasiPage() {
  const router = useRouter();
  const [pair, setPair] = useState<Pair>("belakang");
  const [search, setSearch] = useState("");
  const [angkaByKey, setAngkaByKey] = useState<Record<string, AngkaState>>({});

  const { data, isPending, isFetching, error, refetch } = useQuery({
    queryKey: ["invest-overview-lite"],
    queryFn: fetchInvestOverview,
    staleTime: 60 * 1000,
    gcTime: 30 * 60 * 1000,
    placeholderData: keepPreviousData,
    refetchOnMount: true,
    refetchOnReconnect: true,
  });

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (data?.markets || [])
      .map((market) => bestRowForPair(market, pair))
      .filter(Boolean)
      .filter((row) => {
        if (!row) return false;
        if (!query) return true;
        return (
          row.marketId.toLowerCase().includes(query) || row.marketName.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        if (!a || !b) return 0;
        return (
          b.combo.avgWins15 - a.combo.avgWins15 ||
          Number(b.combo.recommendationScore || 0) - Number(a.combo.recommendationScore || 0) ||
          b.combo.avgScore - a.combo.avgScore ||
          a.marketName.localeCompare(b.marketName)
        );
      }) as InvestRow[];
  }, [data?.markets, pair, search]);

  const activePairLabel = PAIR_OPTIONS.find((item) => item.key === pair)?.label || "2D Belakang";
  const errorMessage = error instanceof Error ? error.message : "";
  const showSkeleton = isPending && !data;

  async function handleRefresh() {
    setAngkaByKey({});
    await refetch();
  }

  async function handleGenerate(row: InvestRow) {
    const key = rowKey(row);
    if (angkaByKey[key]?.loading) return;

    setAngkaByKey((previous) => ({
      ...previous,
      [key]: {
        ...previous[key],
        loading: true,
        copied: false,
        error: undefined,
        copyError: undefined,
      },
    }));

    try {
      const result = await fetchAngkaJadi(row);
      setAngkaByKey((previous) => ({
        ...previous,
        [key]: {
          ...previous[key],
          loading: false,
          generated: true,
          lines: result.lines,
          latestResult: result.latestResult,
        },
      }));
    } catch (requestError) {
      setAngkaByKey((previous) => ({
        ...previous,
        [key]: {
          ...previous[key],
          loading: false,
          error:
            requestError instanceof Error
              ? requestError.message
              : "Angka jadi belum bisa ditampilkan.",
        },
      }));
    }
  }

  async function copyRow(row: InvestRow) {
    const key = rowKey(row);
    const lines = angkaByKey[key]?.lines || [];
    if (!lines.length) return;

    setAngkaByKey((previous) => ({
      ...previous,
      [key]: { ...previous[key], copied: false, copyError: undefined },
    }));

    try {
      await copyText(lineText(lines));
      setAngkaByKey((previous) => ({
        ...previous,
        [key]: { ...previous[key], copied: true, copyError: undefined },
      }));
      window.setTimeout(() => {
        setAngkaByKey((previous) => ({
          ...previous,
          [key]: { ...previous[key], copied: false },
        }));
      }, 1200);
    } catch {
      setAngkaByKey((previous) => ({
        ...previous,
        [key]: {
          ...previous[key],
          copied: false,
          copyError: "Gagal menyalin. Tekan lama angka lalu salin manual.",
        },
      }));
    }
  }

  return (
    <div data-mode="invest" className="animate-rise space-y-4 pb-5">
      <PageTopBar
        title="Invest"
        onBack={() => router.push("/")}
        onRefresh={() => void handleRefresh()}
        refreshing={isFetching}
        refreshLabel="Perbarui Invest"
      />

      <section className="depth-accent animate-soft-pop rounded-3xl border p-4 lg:sticky lg:top-6 lg:z-20">
        <div className="flex items-center gap-3">
          <span className="depth-3 accent-text flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border">
            <Coins size={21} strokeWidth={1.9} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="accent-text text-[9px] lg:text-xs font-black uppercase tracking-[0.18em]">
              Rekomendasi Invest
            </p>
            <h1 className="display mt-1 text-xl text-text">Invest 2D &amp; 3D</h1>
            <p className="mt-1 text-[10px] lg:text-xs font-semibold leading-4 text-text-soft">
              Pilih posisi lalu lihat kombinasi terbaik setiap pasaran.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2 lg:max-w-xl">
          {PAIR_OPTIONS.map((item) => {
            const active = item.key === pair;
            const { Icon } = item;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setPair(item.key);
                  setSearch("");
                }}
                className={`pressable flex min-h-[60px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-1 text-center text-[9px] lg:text-xs font-black uppercase tracking-wide ${
                  active
                    ? "accent-bg-soft accent-border text-text"
                    : "depth-3 border-border-soft text-text-muted hover:border-border"
                }`}
              >
                <Icon
                  size={17}
                  strokeWidth={1.9}
                  className={active ? "text-accent" : "text-text-soft"}
                />
                {item.short}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 px-1 text-[10px] lg:text-xs font-black uppercase tracking-wide text-text-soft">
          <span>{activePairLabel}</span>
          <span>{rows.length} pasaran</span>
        </div>
      </section>

      {errorMessage ? <StateBox text={errorMessage} tone="error" /> : null}

      <div className="relative lg:max-w-md">
        <Search
          size={17}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-soft"
        />
        <Input
          type="text"
          placeholder="Cari pasaran…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-12 rounded-2xl pl-11 pr-11 text-sm font-bold"
        />
        {search ? (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="pressable absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-text-soft hover:bg-white/[0.06]"
            aria-label="Hapus pencarian"
          >
            <X size={16} />
          </button>
        ) : null}
      </div>

      <section className="min-h-[50svh]">
        <div className="mb-3 flex items-end justify-between gap-3 px-1">
          <div>
            <p className="display text-sm text-text">Ranking Pasaran</p>
            <p className="mt-1 text-[10px] lg:text-xs font-semibold text-text-soft">
              Urut berdasarkan riwayat terbaik
            </p>
          </div>
          <span className="text-[10px] lg:text-xs font-black uppercase tracking-wide text-text-soft">
            {rows.length} hasil
          </span>
        </div>

        <div className="space-y-2.5 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 xl:grid-cols-3">
          {showSkeleton ? (
            Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-[124px] rounded-2xl" />
            ))
          ) : rows.length === 0 ? (
            <StateBox
              text={search ? "Pasaran tidak ditemukan." : "Belum ada rekomendasi untuk posisi ini."}
            />
          ) : (
            rows.map((row, index) => (
              <InvestLiteCard
                key={rowKey(row)}
                row={row}
                index={index}
                state={angkaByKey[rowKey(row)] || {}}
                onGenerate={() => handleGenerate(row)}
                onCopy={() => copyRow(row)}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function StateBox({ text, tone = "neutral" }: { text: string; tone?: "neutral" | "error" }) {
  return (
    <div
      className={`animate-soft-pop rounded-2xl border p-4 text-center text-xs font-bold ${
        tone === "error"
          ? "border-danger/30 bg-danger/10 text-danger"
          : "border-dashed border-border-soft text-text-muted"
      }`}
    >
      {text}
    </div>
  );
}

function InvestLiteCard({
  row,
  index,
  state,
  onGenerate,
  onCopy,
}: {
  row: InvestRow;
  index: number;
  state: AngkaState;
  onGenerate: () => void;
  onCopy: () => void;
}) {
  const lines = state.lines || [];
  const generated = Boolean(state.generated);
  const hasLines = lines.length > 0;
  const isRefreshing = generated && Boolean(state.loading);

  return (
    <article
      data-desktop-reveal="rise"
      aria-busy={state.loading}
      className="desktop-hover-card animate-soft-pop depth-1 rounded-2xl border p-3.5"
      style={{ animationDelay: `${Math.min(index, 10) * 22}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="display truncate text-base text-text">{row.marketName}</h2>
          <p className="mt-1 line-clamp-2 text-[11px] lg:text-[13px] font-semibold leading-snug text-text-muted">
            {shortComboLabel(row.combo.label)}
          </p>
        </div>
        <span className="accent-bg-soft accent-text shrink-0 rounded-full px-2.5 py-1 text-[10px] lg:text-xs font-black uppercase tracking-wide">
          {formatWins15(row.combo.avgWins15)}/15
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5" aria-live="polite">
        <MetricChip
          label={isRefreshing ? "Memperbarui" : generated ? "Aktual" : "Estimasi"}
          value={`${generated ? lines.length : lineCountOf(row.combo) || "-"} line`}
          tone={isRefreshing ? "loading" : generated ? "accent" : "neutral"}
        />
        {state.latestResult ? <MetricChip label="Result" value={state.latestResult} /> : null}
      </div>

      {state.error ? (
        <div className="mt-3 rounded-xl border border-danger/30 bg-danger/10 p-3 text-center text-xs font-bold text-danger">
          {state.error}
        </div>
      ) : null}

      {generated && !hasLines && !state.error ? (
        <div className="mt-3 rounded-xl border border-dashed border-border-soft p-3 text-center text-xs font-bold text-text-muted">
          {state.loading ? "Memperbarui angka…" : "Tidak ada line yang lolos kombinasi ini."}
        </div>
      ) : null}

      {hasLines ? (
        <div
          data-desktop-reveal="fade"
          data-motion-key={lineText(lines)}
          className={`num accent-text mt-3 max-h-[150px] overflow-y-auto rounded-xl border border-border-soft bg-black/25 p-3 text-[13px] font-black leading-7 transition-opacity lg:max-h-44 ${
            state.loading ? "opacity-45" : "opacity-100"
          }`}
        >
          {lineText(lines)}
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onGenerate}
          disabled={state.loading}
          className="pressable depth-3 flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-[11px] lg:text-[13px] font-black uppercase tracking-wide text-text-muted disabled:opacity-45"
        >
          {generated ? (
            <RefreshCw size={15} className={state.loading ? "animate-spin" : ""} />
          ) : (
            <Eye size={15} />
          )}
          {state.loading
            ? generated
              ? "Memperbarui…"
              : "Menghitung…"
            : generated
              ? "Lihat Ulang"
              : "Lihat Angka"}
        </button>
        <button
          type="button"
          onClick={onCopy}
          data-motion-feedback={state.copied ? "success" : undefined}
          disabled={!hasLines || state.loading}
          className="pressable accent-bg-soft accent-text flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 text-[11px] lg:text-[13px] font-black uppercase tracking-wide disabled:opacity-45"
        >
          {state.copied ? <Check size={15} /> : <ClipboardCopy size={15} />}
          {state.copied ? "Tersalin" : "Copy"}
        </button>
      </div>

      {state.copyError ? (
        <p className="mt-2 text-center text-[10px] lg:text-xs font-bold text-danger">
          {state.copyError}
        </p>
      ) : null}
    </article>
  );
}

type MetricTone = "neutral" | "accent" | "loading";

function MetricChip({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: MetricTone;
}) {
  const toneClass =
    tone === "accent"
      ? "accent-bg-soft accent-border accent-text"
      : tone === "loading"
        ? "accent-bg-soft accent-border accent-text animate-pulse"
        : "border-border-soft bg-white/[0.035] text-text-soft";
  const valueClass = tone === "neutral" ? "text-text-muted" : "text-text";

  return (
    <span
      className={`rounded-full border px-2.5 py-1 text-[10px] lg:text-xs font-black uppercase tracking-wide transition-colors ${toneClass}`}
    >
      {label} <span className={valueClass}>{value}</span>
    </span>
  );
}
