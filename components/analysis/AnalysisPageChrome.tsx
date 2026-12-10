import { Check, RefreshCw, RotateCcw, Sparkles, type LucideIcon } from "lucide-react";
import {
  customFocusLabel,
  customFocusSubtitle,
  type CustomFocus,
  type TargetPair,
} from "@/lib/analysis/customDigit";
import { analysisScopeLabel, targetPairLabel, type AnalysisScope } from "./ScopeSelectors";
import { PageTopBar } from "@/components/layout/PageTopBar";
import { Button } from "@/components/ui/Button";
import { formatMarketName } from "@/lib/markets/format";

function SelectionChip({
  label,
  value,
  onReset,
  disabled,
}: {
  label: string;
  value: string;
  onReset: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onReset}
      disabled={disabled}
      className="pressable depth-3 flex min-h-10 min-w-0 items-center gap-2 rounded-2xl border px-3 py-2 text-left hover:border-border disabled:cursor-wait disabled:opacity-60 lg:min-h-9 lg:py-1.5"
      aria-label={`Ganti ${label}`}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[9px] lg:text-xs font-black uppercase tracking-wide text-text-soft">
          {label}
        </span>
        <span className="accent-text block break-words text-[10px] lg:text-xs font-black uppercase tracking-wide">
          {value}
        </span>
      </span>
      <RotateCcw size={13} className="shrink-0 text-text-soft" />
    </button>
  );
}

export function AnalysisPageChrome({
  title,
  icon: Icon,
  marketId,
  isAI,
  isBBFS,
  isRekapCustom,
  needsTargetPair,
  analysisScope,
  targetPair,
  customFocus,
  loading,
  canStartAnalyze,
  hasResult = false,
  onBack,
  onStartAnalyze,
  onAIScopeReset,
  onTargetPairReset,
  onBBFSScopeReset,
  onCustomFocusReset,
}: {
  title: string;
  icon: LucideIcon;
  marketId: string;
  isAI: boolean;
  isBBFS: boolean;
  isRekapCustom: boolean;
  needsTargetPair: boolean;
  analysisScope: AnalysisScope | null;
  targetPair: TargetPair | null;
  customFocus: CustomFocus | null;
  loading: boolean;
  canStartAnalyze: boolean;
  hasResult?: boolean;
  onBack: () => void;
  onStartAnalyze: () => void;
  onAIScopeReset: () => void;
  onTargetPairReset: () => void;
  onBBFSScopeReset: () => void;
  onCustomFocusReset: () => void;
}) {
  const hasSelection =
    (isAI && Boolean(analysisScope)) ||
    (needsTargetPair && Boolean(targetPair)) ||
    (isBBFS && Boolean(analysisScope && analysisScope !== "default")) ||
    (isRekapCustom && Boolean(customFocus));

  // Stepper khusus desktop (tidak tampil di mobile): merangkum urutan
  // langkah yang sama persis dengan flags yang sudah ada.
  const firstStepLabel = isRekapCustom
    ? "Jenis Rekap"
    : needsTargetPair
      ? "Fokus 2D"
      : isAI
        ? "Jenis AI"
        : isBBFS
          ? "Jenis BBFS"
          : null;
  const steps: Array<{ label: string; state: "done" | "active" | "todo" }> = [];
  if (firstStepLabel) {
    steps.push({
      label: firstStepLabel,
      state: hasResult || hasSelection ? "done" : "active",
    });
  }
  steps.push({
    label: isRekapCustom ? "Filter" : "Parameter",
    state: hasResult ? "done" : hasSelection || !firstStepLabel ? "active" : "todo",
  });
  steps.push({ label: "Hasil", state: hasResult ? "active" : "todo" });

  return (
    <>
      <div className="mb-3">
        <PageTopBar title="Analisa" onBack={onBack} backLabel="Kembali" />
      </div>

      <section className="animate-rise depth-accent relative mb-4 overflow-hidden rounded-3xl border p-4 lg:p-3">
        <div className="accent-bg-soft absolute -right-12 -top-12 h-28 w-28 rounded-full blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="depth-3 accent-text flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border">
            <Icon size={22} strokeWidth={1.9} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="accent-text text-[9px] lg:text-xs font-black uppercase tracking-[0.18em]">
              Pasaran Analisa
            </div>
            <h1 className="display mt-1 break-words text-[2rem] leading-none text-text sm:text-[2.25rem]">
              {formatMarketName(marketId)}
            </h1>
            <div className="depth-3 accent-text mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] lg:text-xs font-black uppercase tracking-wide">
              <Sparkles size={10} /> {title}
            </div>
          </div>
        </div>

        {hasSelection ? (
          <div className="relative mt-4 grid grid-cols-1 gap-2">
            {isAI && analysisScope ? (
              <SelectionChip
                label="AI"
                value={analysisScopeLabel(analysisScope)}
                onReset={onAIScopeReset}
                disabled={loading}
              />
            ) : null}
            {needsTargetPair && targetPair ? (
              <SelectionChip
                label="Fokus"
                value={targetPairLabel(targetPair)}
                onReset={onTargetPairReset}
                disabled={loading}
              />
            ) : null}
            {isBBFS && analysisScope && analysisScope !== "default" ? (
              <SelectionChip
                label="BBFS"
                value={analysisScopeLabel(analysisScope)}
                onReset={onBBFSScopeReset}
                disabled={loading}
              />
            ) : null}
            {isRekapCustom && customFocus ? (
              <SelectionChip
                label="Rekap"
                value={`${customFocusLabel(customFocus)} · ${customFocusSubtitle(customFocus)}`}
                onReset={onCustomFocusReset}
                disabled={loading}
              />
            ) : null}
          </div>
        ) : null}

        <ol className="relative hidden items-center gap-2 lg:mt-2 lg:flex" aria-label="Langkah analisa">
          {steps.map((step, index) => (
            <li
              key={step.label}
              className="flex items-center gap-2"
              aria-current={step.state === "active" ? "step" : undefined}
            >
              {index > 0 ? <span className="h-px w-6 bg-white/10" aria-hidden="true" /> : null}
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-black ${
                  step.state === "done"
                    ? "accent-bg-soft accent-border accent-text"
                    : step.state === "active"
                      ? "border-primary bg-primary text-white"
                      : "border-border-soft text-text-soft"
                }`}
              >
                {step.state === "done" ? <Check size={13} strokeWidth={3} /> : index + 1}
              </span>
              <span
                className={`text-xs font-semibold ${step.state === "todo" ? "text-text-soft" : "text-text"}`}
              >
                {step.label}
                <span className="sr-only">
                  {step.state === "done" ? " (selesai)" : step.state === "active" ? " (langkah aktif)" : ""}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {canStartAnalyze || loading ? (
        <Button
          variant="accent"
          size="lg"
          className="mb-4 w-full"
          onClick={onStartAnalyze}
          disabled={loading}
        >
          <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          {loading ? "Memproses..." : "Mulai Analisa"}
        </Button>
      ) : null}
    </>
  );
}
