"use client";

import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Check, Clipboard, Search, Square, SquareCheckBig, X } from "lucide-react";
import {
  ADAPTIVE_AI_DIGIT_COUNTS,
  ADAPTIVE_BBFS_DIGIT_COUNTS,
  ADAPTIVE_TARGETS,
} from "@/lib/adaptive/types";
import type { Posisi, ScanMode, Target2D, Target3D } from "@/lib/engine/types";
import { useMarketsQuery } from "@/lib/markets/useMarketsQuery";
import { is3DMode, isJalurMode, isPositionMode, maxScanDigitCount } from "@/lib/shared/scan-mode";
import ThemedSelect, { type ThemedSelectOption } from "../_components/ThemedSelect";

type Market = { id: string; name?: string | null; lastResult?: string };
type AdaptiveBatchMode = "adaptive_bbfs" | "adaptive_ai";
type BatchMode = ScanMode | AdaptiveBatchMode;
type BatchResult = {
  results: { id: string; name: string; digits: string }[];
  lineSeparator?: string;
};

const MAX_MARKETS = 35;
const MODES: { value: BatchMode; label: string; digits: number }[] = [
  { value: "posisi", label: "Posisi", digits: 7 },
  { value: "ai_2d_belakang", label: "AI 2D", digits: 4 },
  { value: "bbfs_2d_belakang", label: "BBFS 2D", digits: 7 },
  { value: "jalur_2d", label: "Jalur 2D", digits: 1 },
  { value: "adaptive_bbfs", label: "Adaptive BBFS", digits: 7 },
  { value: "adaptive_ai", label: "Adaptive Angka Ikut (AI)", digits: 4 },
  { value: "jumlah_2d_belakang", label: "Jumlah 2D", digits: 4 },
  { value: "ai_3d", label: "AI 3D", digits: 8 },
  { value: "bbfs_3d", label: "BBFS 3D", digits: 8 },
  { value: "off_posisi", label: "OFF Posisi", digits: 3 },
  { value: "off_2d_belakang", label: "OFF 2D", digits: 3 },
  { value: "off_jumlah_2d_belakang", label: "OFF Jumlah 2D", digits: 3 },
  { value: "off_3d", label: "OFF 3D", digits: 3 },
  { value: "shio", label: "Shio", digits: 6 },
  { value: "off_shio", label: "OFF Shio", digits: 6 },
];

const POSITION_OPTIONS: ThemedSelectOption[] = [
  { value: "A", label: "AS" },
  { value: "C", label: "COP" },
  { value: "K", label: "KPL" },
  { value: "E", label: "EKR" },
];

const TARGET_3D_OPTIONS: ThemedSelectOption[] = [
  { value: "depan", label: "Depan" },
  { value: "belakang", label: "Belakang" },
];

const TARGET_2D_OPTIONS: ThemedSelectOption[] = [
  { value: "depan", label: "Depan" },
  { value: "tengah", label: "Tengah" },
  { value: "belakang", label: "Belakang" },
];

const ADAPTIVE_TARGET_OPTIONS: ThemedSelectOption[] = [
  { value: ADAPTIVE_TARGETS[0], label: "Belakang (Adaptive V2)" },
];

function isAdaptiveMode(mode: BatchMode): mode is AdaptiveBatchMode {
  return mode === "adaptive_bbfs" || mode === "adaptive_ai";
}

async function writeClipboard(value: string) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const area = document.createElement("textarea");
    area.value = value;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

export default function BatchScanPage() {
  const {
    data: sharedMarkets = [],
    isPending: marketsPending,
    error: marketsQueryError,
  } = useMarketsQuery();
  const markets = sharedMarkets as Market[];
  const marketsLoading = marketsPending && markets.length === 0;
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [scanMode, setScanMode] = useState<BatchMode>("bbfs_2d_belakang");
  const [targetPos, setTargetPos] = useState<Posisi>("K");
  const [target2D, setTarget2D] = useState<Target2D>("belakang");
  const [target3D, setTarget3D] = useState<Target3D>("belakang");
  const [rounds, setRounds] = useState(14);
  const [patah, setPatah] = useState(0);
  const [digitCount, setDigitCount] = useState(7);
  const [topRanks, setTopRanks] = useState<number[]>([1]);
  const [separator, setSeparator] = useState("➜");
  const [result, setResult] = useState<BatchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const adaptive = isAdaptiveMode(scanMode);
  const marketsError =
    marketsQueryError instanceof Error
      ? marketsQueryError.message
      : marketsQueryError
        ? "Gagal memuat pasaran."
        : "";
  const visibleError = error || marketsError;

  const filteredMarkets = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return markets;
    return markets.filter((market) =>
      `${market.id} ${market.name || ""}`.toLowerCase().includes(normalized),
    );
  }, [markets, query]);

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const outputText = useMemo(() => {
    if (!result) return "";
    const activeSeparator = result.lineSeparator || separator;
    return result.results.map((row) => `${row.name} ${activeSeparator} ${row.digits}`).join("\n");
  }, [result, separator]);

  function changeMode(mode: BatchMode) {
    setScanMode(mode);
    setDigitCount(MODES.find((item) => item.value === mode)?.digits ?? 7);
    if (isAdaptiveMode(mode)) {
      setTopRanks([1]);
      setTarget2D(ADAPTIVE_TARGETS[0]);
    }
    setResult(null);
    setError("");
  }

  function changeRounds(value: number) {
    setRounds(value);
    setPatah((current) => Math.min(current, value));
  }

  function toggleMarket(id: string) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.length < MAX_MARKETS
          ? [...current, id]
          : current,
    );
  }

  function selectVisible() {
    setSelected(
      [...new Set([...selected, ...filteredMarkets.map((market) => market.id)])].slice(
        0,
        MAX_MARKETS,
      ),
    );
  }

  function toggleRank(rank: number) {
    setTopRanks((current) => {
      if (current.includes(rank)) {
        const next = current.filter((item) => item !== rank);
        return next.length ? next : [1];
      }
      return [...current, rank].sort((a, b) => a - b);
    });
  }

  async function runBatch() {
    if (!selected.length) {
      setError("Pilih minimal satu pasaran.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/batch-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marketIds: selected,
          scanMode,
          targetPos,
          target2D: adaptive ? ADAPTIVE_TARGETS[0] : target2D,
          target3D,
          digitCount,
          topRanks: adaptive ? [1] : topRanks,
          L: rounds,
          patah,
          lineSeparator: separator,
        }),
      });
      const data = await response.json();
      if (!response.ok || data?.error) throw new Error(data?.error || "Batch scan gagal.");
      setResult(data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Batch scan gagal.");
    } finally {
      setLoading(false);
    }
  }

  async function copyOutput() {
    if (!outputText) return;
    await writeClipboard(outputText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  const digitValues: readonly number[] = isAdaptiveMode(scanMode)
    ? scanMode === "adaptive_ai"
      ? ADAPTIVE_AI_DIGIT_COUNTS
      : ADAPTIVE_BBFS_DIGIT_COUNTS
    : Array.from({ length: maxScanDigitCount(scanMode) }, (_, index) => index + 1);
  const digitOptions: ThemedSelectOption[] = digitValues.map((digit) => ({
    value: String(digit),
    label: `${digit} ${isJalurMode(scanMode as ScanMode) ? "jalur" : "digit"}`,
  }));

  return (
    <div className="batch-workspace animate-fade-in">
      <div className="desktop-controls batch-rail">
        <fieldset disabled={loading} className="batch-settings-panel min-w-0">
        <section className="batch-settings-card depth-1 rounded-2xl border p-3 sm:p-4">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField
                label="Data uji"
                value={rounds}
                min={1}
                max={100}
                hint="maks. 100"
                onChange={changeRounds}
                disabled={adaptive}
              />
              <NumberField
                label="Patah"
                value={patah}
                min={0}
                max={rounds}
                hint={`maks. ${rounds}`}
                onChange={setPatah}
                disabled={adaptive}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <ThemedSelect
                label="Jenis"
                value={scanMode}
                options={MODES}
                onChange={(value) => changeMode(value as BatchMode)}
                wide
              />

              {!adaptive && isPositionMode(scanMode) ? (
                <ThemedSelect
                  label="Target"
                  value={targetPos}
                  options={POSITION_OPTIONS}
                  onChange={(value) => setTargetPos(value as Posisi)}
                  align="end"
                />
              ) : !adaptive && is3DMode(scanMode) ? (
                <ThemedSelect
                  label="Target"
                  value={target3D}
                  options={TARGET_3D_OPTIONS}
                  onChange={(value) => setTarget3D(value as Target3D)}
                  align="end"
                />
              ) : adaptive ? (
                <ThemedSelect
                  label="Target"
                  value={ADAPTIVE_TARGETS[0]}
                  options={ADAPTIVE_TARGET_OPTIONS}
                  onChange={(value) => setTarget2D(value as Target2D)}
                  disabled
                  align="end"
                />
              ) : (
                <ThemedSelect
                  label="Target"
                  value={target2D}
                  options={TARGET_2D_OPTIONS}
                  onChange={(value) => setTarget2D(value as Target2D)}
                  align="end"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <ThemedSelect
                label={isJalurMode(scanMode as ScanMode) ? "Jumlah jalur" : "Jumlah digit"}
                value={String(digitCount)}
                options={digitOptions}
                onChange={(value) => setDigitCount(Number(value))}
              />
              <TextField
                label="Pemisah output"
                value={separator}
                onChange={(value) => setSeparator(value.slice(0, 16))}
              />
            </div>

            {!adaptive ? (
              <div>
                <FieldLabel>Peringkat yang dipakai</FieldLabel>
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((rank) => {
                    const active = topRanks.includes(rank);
                    return (
                      <button
                        key={rank}
                        type="button"
                        onClick={() => toggleRank(rank)}
                        className={`pressable flex h-12 items-center justify-center gap-1.5 rounded-xl border text-[10px] lg:text-xs font-black uppercase tracking-wide shadow-inner shadow-black/10 ${active ? "border-primary/40 bg-primary/15 text-primary-soft" : "border-border-soft bg-surface text-text-muted"}`}
                      >
                        {active ? <SquareCheckBig size={15} /> : <Square size={15} />} Top {rank}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </section>
        </fieldset>

        <div className="batch-actions rounded-2xl border border-border-soft bg-bg-deep/95 p-2.5">
          <p className="mb-2 text-center text-xs font-semibold text-text-muted" aria-live="polite">
            {selected.length ? `${selected.length} pasaran dipilih` : "Pilih minimal satu pasaran."}
          </p>
          <button
            type="button"
            onClick={runBatch}
            disabled={loading || marketsLoading || !selected.length}
            className="batch-run-button pressable flex h-[3.25rem] w-full items-center justify-center rounded-xl border border-primary/70 bg-primary px-4 text-sm font-black text-bg-deep shadow-[0_10px_24px_color-mix(in_srgb,var(--color-primary)_16%,transparent)] transition-colors hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? `Memproses ${selected.length} pasaran…` : "Batch Scan Sekarang"}
          </button>
        </div>
      </div>

      <section className="batch-market-card depth-1 rounded-2xl border p-3 sm:p-4">
        <fieldset disabled={loading} className="m-0 min-w-0 border-0 p-0">
          <div className="batch-market-header mb-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[9px] lg:text-xs font-black uppercase tracking-[0.15em] text-text-soft">
                Daftar pasaran
              </p>
              <h2 className="display text-base text-text">
                Dipilih {selected.length}/{MAX_MARKETS}
              </h2>
            </div>
            {selected.length ? (
              <button
                type="button"
                onClick={() => setSelected([])}
                className="batch-clear-button pressable flex h-8 items-center gap-1 rounded-lg border border-danger/25 bg-danger/10 px-2.5 text-[9px] lg:text-xs font-black uppercase text-danger"
              >
                <X size={13} /> Bersihkan
              </button>
            ) : null}
          </div>

          <div className="batch-market-toolbar">
            <div className="relative mb-2.5">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-soft"
                size={16}
              />
              <input
                aria-label="Cari pasaran Batch"
                name="batch-market-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari pasaran"
                className="h-12 w-full rounded-xl border border-border-soft bg-surface pl-9 pr-3 text-sm font-black text-text outline-none shadow-inner shadow-black/10 focus:border-primary/50"
              />
            </div>

            <button
              type="button"
              onClick={selectVisible}
              disabled={marketsLoading || !filteredMarkets.length}
              className="batch-select-visible pressable mb-2.5 h-10 w-full rounded-xl border border-border-soft bg-surface text-[10px] lg:text-xs font-black uppercase tracking-wide text-text-muted shadow-inner shadow-black/10 disabled:opacity-50"
            >
              Pilih semua hasil pencarian
            </button>
          </div>

          <div className="batch-market-list grid max-h-[22rem] grid-cols-3 gap-1.5 overflow-y-auto pr-1">
            {filteredMarkets.map((market) => {
              const active = selectedSet.has(market.id);
              return (
                <button
                  key={market.id}
                  type="button"
                  aria-pressed={active}
                  title={market.name || market.id}
                  onClick={() => toggleMarket(market.id)}
                  className={`batch-market-chip render-lazy-row pressable flex min-h-12 items-center justify-between gap-1 rounded-xl border px-2 py-2 text-left shadow-inner shadow-black/10 ${active ? "border-primary/45 bg-primary/15" : "border-border-soft bg-surface"}`}
                >
                  <span
                    className={`batch-market-name line-clamp-2 text-[9px] lg:text-xs font-black uppercase leading-snug ${active ? "text-primary-soft" : "text-text"}`}
                  >
                    {market.name || market.id}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`batch-market-check hidden h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border lg:flex ${active ? "border-primary bg-primary text-white" : "border-border-strong text-transparent"}`}
                  >
                    <Check size={12} strokeWidth={3} />
                  </span>
                  {active ? (
                    <Check size={13} className="shrink-0 text-primary-soft lg:hidden" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {visibleError ? (
            <div role="alert" className="mt-3 rounded-xl border border-danger/30 bg-danger/10 p-2.5 text-xs font-bold text-danger">
              {visibleError}
            </div>
          ) : null}
        </fieldset>
      </section>

      <div className="desktop-results batch-results">
        {result ? (
          <section className="desktop-result-enter depth-1 rounded-2xl border p-3 sm:p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <FieldLabel>Hasil siap copy</FieldLabel>
              <button
                type="button"
                onClick={copyOutput}
                data-motion-feedback={copied ? "success" : undefined}
                className="pressable flex h-8 items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-2.5 text-[9px] lg:h-11 lg:px-4 lg:text-xs font-black uppercase tracking-wide text-primary-soft"
              >
                {copied ? <Check size={13} /> : <Clipboard size={13} />}
                {copied ? "Tersalin" : "Copy"}
              </button>
            </div>
            <textarea
              readOnly
              value={outputText}
              rows={Math.min(Math.max(result.results.length, 4), 12)}
              onFocus={(event) => event.currentTarget.select()}
              className="num w-full resize-none rounded-xl border border-border-soft bg-surface p-3 text-xs font-black leading-6 text-text outline-none shadow-inner shadow-black/10 focus:border-primary/50 lg:p-4 lg:text-sm lg:leading-7"
              aria-label="Hasil Batch Scan siap disalin"
            />
          </section>
        ) : (
          <WorkspacePlaceholder
            title="Hasil Batch Scan"
            description="Atur parameter di kiri, pilih pasaran di kanan, lalu jalankan Batch Scan. Output siap disalin akan tampil di sini."
            busy={loading}
          />
        )}
      </div>
    </div>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <span className="mb-1.5 block text-[10px] lg:text-xs font-black uppercase tracking-[0.11em] text-text-muted">
      {children}
    </span>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  hint,
  onChange,
  disabled = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  hint?: string;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState(String(value));
  const cancelBlurRef = useRef(false);

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    if (disabled) return;
    if (draft.trim() === "") {
      setDraft(String(value));
      return;
    }

    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }

    const integer = Math.trunc(parsed);
    const normalized = Math.max(min, Math.min(max, integer));
    setDraft(String(normalized));
    if (normalized !== value) onChange(normalized);
  };

  return (
    <label className={`block min-w-0 ${disabled ? "opacity-45" : ""}`}>
      <FieldLabel>{label}</FieldLabel>
      <div className="relative">
        <input
          type="number"
          inputMode="numeric"
          value={draft}
          min={min}
          max={max}
          disabled={disabled}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value)}
          onBlur={() => {
            if (cancelBlurRef.current) {
              cancelBlurRef.current = false;
              setDraft(String(value));
              return;
            }
            commit();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") {
              cancelBlurRef.current = true;
              setDraft(String(value));
              event.currentTarget.blur();
            }
          }}
          className="h-12 w-full rounded-xl border border-border-soft bg-surface px-3 pr-16 text-sm font-black text-text outline-none shadow-inner shadow-black/10 focus:border-primary/50 disabled:cursor-not-allowed disabled:text-text-soft"
        />
        {hint ? (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] lg:text-xs font-black text-text-soft">
            {hint}
          </span>
        ) : null}
      </div>
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0">
      <FieldLabel>{label}</FieldLabel>
      <input
        value={value}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        className="h-12 w-full rounded-xl border border-border-soft bg-surface px-3 text-sm font-black text-text outline-none shadow-inner shadow-black/10 focus:border-primary/50"
      />
    </label>
  );
}
