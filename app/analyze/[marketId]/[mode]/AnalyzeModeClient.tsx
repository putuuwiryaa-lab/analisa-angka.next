"use client";

import { memo, useCallback, useEffect, useRef } from "react";
import { ParamSelector } from "@/components/analysis/ParamSelector";
import { CustomDigitBuilder } from "@/components/analysis/CustomDigitBuilder";
import { RekapResult } from "@/components/analysis/RekapResult";
import { AnalysisResult } from "@/components/analysis/AnalysisResult";
import { AnalysisPageChrome } from "@/components/analysis/AnalysisPageChrome";
import { MODES, isModeKey, type ModeKey } from "@/components/analysis/modes";
import { useAnalysisController } from "@/components/analysis/useAnalysisController";
import { typeMeta } from "@/lib/analysis/constants";
import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";
import {
  AIScopeSelector,
  BBFSScopeSelector,
  RekapFocusSelector,
  TargetPairSelector,
} from "@/components/analysis/ScopeSelectors";

const MemoizedAnalysisPageChrome = memo(AnalysisPageChrome);
const MemoizedCustomDigitBuilder = memo(CustomDigitBuilder);
const MemoizedAnalysisResult = memo(AnalysisResult);
const MemoizedRekapResult = memo(RekapResult);

function StandardAnalyzeModePage({ marketId, type }: { marketId: string; type: ModeKey }) {
  const { title, Icon } = MODES[type];
  const { state, flags, handlers, custom } = useAnalysisController({ type, marketId });
  const { param, targetPair, analysisScope, loading, result, error, customFocus } = state;
  const handleStartAnalyze = useCallback(
    () => handlers.handleAnalyze(param || 1),
    [handlers.handleAnalyze, param],
  );

  // Desktop: setelah langkah berganti, fokus keyboard berpindah ke tombol
  // pertama panel berikutnya (panel sebelumnya unmount dan fokus hilang).
  // Hanya >=1024px; mobile tidak terpengaruh.
  const controlsRef = useRef<HTMLDivElement>(null);
  const prevPanelRef = useRef<string | null>(null);
  const seenPanelRef = useRef(false);
  const panelKey = flags.showAIScopeSelector
    ? "ai-scope"
    : flags.showBBFSScopeSelector
      ? "bbfs-scope"
      : flags.showTargetPairSelector
        ? "target-pair"
        : flags.showRekapFocusSelector
          ? "rekap-focus"
          : flags.showParamSelector
            ? "param"
            : flags.showCustomDigitBuilder
              ? "builder"
              : null;
  useEffect(() => {
    if (!panelKey) {
      prevPanelRef.current = null;
      return;
    }
    const isTransition = seenPanelRef.current && prevPanelRef.current !== panelKey;
    prevPanelRef.current = panelKey;
    seenPanelRef.current = true;
    if (!isTransition) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    const target = controlsRef.current?.querySelector<HTMLElement>(
      `[data-step-panel="${panelKey}"] button:not([disabled])`,
    );
    target?.focus({ preventScroll: true });
  }, [panelKey]);

  return (
    <div data-mode={type} className="animate-rise desktop-workspace pb-8">
      <div ref={controlsRef} className="desktop-controls">
        <MemoizedAnalysisPageChrome
          title={title}
          icon={Icon}
          marketId={marketId}
          isAI={flags.isAI}
          isBBFS={flags.isBBFS}
          isRekapCustom={flags.isRekapCustom}
          needsTargetPair={flags.needsTargetPair}
          analysisScope={analysisScope}
          targetPair={targetPair}
          customFocus={customFocus}
          loading={loading}
          hasResult={Boolean(result)}
          canStartAnalyze={flags.canStartAnalyze}
          onBack={handlers.handleBack}
          onStartAnalyze={handleStartAnalyze}
          onAIScopeReset={handlers.resetScope}
          onTargetPairReset={handlers.handleTargetPairReset}
          onBBFSScopeReset={handlers.resetScope}
          onCustomFocusReset={handlers.handleCustomFocusReset}
        />

        {flags.showAIScopeSelector && (
          <div data-step-panel="ai-scope">
            <AIScopeSelector onSelect={handlers.handleScopeSelect} />
          </div>
        )}
        {flags.showTargetPairSelector && (
          <div data-step-panel="target-pair">
            <TargetPairSelector onSelect={handlers.handleTargetPairSelect} />
          </div>
        )}
        {flags.showBBFSScopeSelector && (
          <div data-step-panel="bbfs-scope">
            <BBFSScopeSelector onSelect={handlers.handleScopeSelect} />
          </div>
        )}
        {flags.showRekapFocusSelector && (
          <div data-step-panel="rekap-focus">
            <RekapFocusSelector onSelect={handlers.selectCustomFocus} />
          </div>
        )}

        {flags.showParamSelector && (!flags.autoMode || Boolean(param)) && (
          <div data-step-panel="param">
            <ParamSelector
              type={type}
              param={param}
              analysisScope={analysisScope || "default"}
              persistent
              loading={loading}
              onAnalyze={handlers.handleAnalyze}
            />
          </div>
        )}

        {customFocus && (
          <div data-step-panel="builder">
            <MemoizedCustomDigitBuilder
              show={flags.showCustomDigitBuilder}
              marketId={marketId}
              customFocus={customFocus}
              loading={loading}
              onGenerate={handlers.handleCustomDigitGenerate}
              {...custom}
            />
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 hidden rounded-2xl border border-danger/30 bg-danger/10 p-4 text-center text-xs font-bold text-danger lg:block"
          >
            {error}
          </div>
        )}
      </div>
      <div className="desktop-results">
        {error && (
          <div
            role="alert"
            className="animate-rise my-4 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-center text-xs font-bold text-danger lg:hidden"
          >
            {error}
          </div>
        )}

        {result && type === "rekap" && <MemoizedRekapResult result={result} />}
        {result && type !== "rekap" && (
          <MemoizedAnalysisResult
            type={type}
            result={result}
            param={param}
            marketId={marketId}
            label={typeMeta[type]?.label || ""}
            targetPair={targetPair || "belakang"}
            analysisScope={analysisScope || "default"}
            detailValidationOpen={state.detailValidationOpen}
            setDetailValidationOpen={state.setDetailValidationOpen}
            angkaJadiOpen={state.angkaJadiOpen}
            setAngkaJadiOpen={state.setAngkaJadiOpen}
          />
        )}
        {!result && (
          <WorkspacePlaceholder
            title={loading ? "Memproses analisa…" : "Hasil Analisa"}
            description="Pilih target dan pengaturan di panel kiri. Hasil beserta riwayat evaluasinya akan tampil di sini."
            busy={loading}
          />
        )}
      </div>
    </div>
  );
}

export default function AnalyzeModeClient({ marketId, mode }: { marketId: string; mode: string }) {
  const type = isModeKey(mode) ? mode : "ai";
  return <StandardAnalyzeModePage marketId={marketId} type={type} />;
}
