"use client";

import {
  Binary,
  Combine,
  Feather,
  Hash,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";

type ParamConfig = {
  title: string;
  values: number[];
  labels?: Record<number, string>;
  hints?: Record<number, string>;
};

function isBbfsGgbkScope(scope: string) {
  return scope === "3d" || scope === "2d_depan" || scope === "2d_tengah" || scope === "2d_belakang";
}

function parameterIcon(type: string, value: number): LucideIcon {
  if (type === "ai" && value === 7) return Binary;
  if (type === "ai" && value === 8) return Scale;
  if (type === "bbfs" && value === 10) return Combine;
  if (type === "mati" || type === "jumlah" || type === "shio") {
    if (value === 1) return Feather;
    if (value === 2) return SlidersHorizontal;
    return ShieldCheck;
  }
  return Hash;
}

export function ParamSelector({
  type,
  param,
  analysisScope = "default",
  persistent = false,
  loading = false,
  onAnalyze,
}: {
  type: string;
  param: number | null;
  analysisScope?: string;
  persistent?: boolean;
  loading?: boolean;
  onAnalyze: (param: number) => void;
}) {
  if (type === "rekap" || (param !== 0 && !persistent)) return null;

  const aiValues =
    analysisScope === "3d" ? [1, 3, 5, 7, 8] : analysisScope === "4d" ? [1, 2, 4] : [2, 4, 6, 7, 8];
  const aiTitle =
    analysisScope === "3d"
      ? "Pilih Jenis Angka Ikut 3D"
      : analysisScope === "4d"
        ? "Pilih Jenis Angka Ikut 4D"
        : "Pilih Jenis Angka Ikut 2D";
  const bbfsValues = isBbfsGgbkScope(analysisScope) ? [7, 8, 9, 10] : [7, 8, 9];

  const options: Record<string, ParamConfig> = {
    ai: { title: aiTitle, values: aiValues, labels: { 7: "GANJIL GENAP", 8: "BESAR KECIL" } },
    bbfs: {
      title: "Pilih Output BBFS",
      values: bbfsValues,
      labels: { 10: "GENAP GANJIL × BESAR KECIL" },
      hints: { 10: "8 DIGIT" },
    },
    mati: {
      title: "Pilih Jumlah Digit OFF",
      values: [1, 2, 3],
      hints: { 1: "RINGAN", 2: "SEIMBANG", 3: "KETAT" },
    },
    jumlah: {
      title: "Pilih Jumlah OFF",
      values: [1, 2, 3],
      hints: { 1: "RINGAN", 2: "SEIMBANG", 3: "KETAT" },
    },
    shio: {
      title: "Pilih Jumlah Shio Mati",
      values: [1, 2, 3],
      hints: { 1: "RINGAN", 2: "SEIMBANG", 3: "KETAT" },
    },
  };

  const cfg = options[type] || options.ai;
  const isAiMode = type === "ai";
  const isBBFSMode = type === "bbfs";

  return (
    <div
      data-param-selector=""
      className={cn("animate-soft-pop depth-1 mt-4 rounded-3xl border p-4 lg:p-3", param !== 0 && "hidden lg:block")}
      aria-busy={loading}
    >
      <div className="mb-4 text-center lg:mb-3 lg:text-left">
        <div className="display accent-text text-sm">{cfg.title}</div>
        <p className="mt-1.5 text-xs font-medium text-text-muted">
          {param ? "Pilih output lain untuk membandingkan hasil." : "Pilih parameter untuk memulai analisa."}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label={cfg.title}>
        {cfg.values.map((value, index) => {
          const isBbfsGgbk = isBBFSMode && value === 10;
          const isSpecial = (isAiMode && (value === 7 || value === 8)) || isBbfsGgbk;
          const hint = cfg.hints?.[value];
          const label = cfg.labels?.[value] || String(value);
          const showDigitHint = (isAiMode && !isSpecial) || (isBBFSMode && !isBbfsGgbk);
          const Icon = parameterIcon(type, value);

          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={param === value}
              disabled={loading}
              onClick={() => onAnalyze(value)}
              className={cn(
                "pressable animate-soft-pop depth-3 accent-text group relative flex items-center rounded-2xl border text-left hover:border-border hover:bg-white/[0.06] disabled:cursor-wait disabled:opacity-60",
                param === value && "accent-bg-soft accent-border ring-1 ring-[var(--accent)] lg:pointer-events-none",
                isSpecial
                  ? "col-span-3 min-h-[76px] justify-start gap-3 px-4 py-3 lg:min-h-[60px]"
                  : "min-h-[76px] justify-center gap-2 px-2.5 py-3 lg:min-h-[60px]",
              )}
              style={{ animationDelay: `${Math.min(index, 6) * 28}ms` }}
            >
              <span className={cn("depth-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-150 group-hover:scale-[1.05]", !isSpecial && "lg:hidden")}>
                <Icon size={17} strokeWidth={1.9} />
              </span>

              <span className="min-w-0">
                <span
                  className={cn(
                    "display block",
                    isSpecial ? "text-[14px] leading-5" : "text-xl leading-none",
                  )}
                >
                  {label}
                </span>
                {showDigitHint ? (
                  <span className="mt-1 block text-[9px] lg:text-xs font-bold uppercase tracking-wide text-text-muted">
                    DIGIT
                  </span>
                ) : null}
                {hint ? (
                  <span className="mt-1 block text-[9px] lg:text-xs font-bold uppercase tracking-wide text-text-muted">
                    {hint}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
