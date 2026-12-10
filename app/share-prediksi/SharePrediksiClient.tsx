"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  Binary,
  Boxes,
  Check,
  ChevronRight,
  ClipboardCopy,
  Coins,
  Combine,
  Eraser,
  Gauge,
  Grid3X3,
  Hash,
  Layers3,
  Layers2,
  ListChecks,
  Loader2,
  MoveHorizontal,
  PanelLeft,
  PanelRight,
  Scale,
  Search,
  Share2,
  ShieldAlert,
  TextCursorInput,
  WandSparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { MODE_LABEL, REKAP_BADGE_OPTION, REKAP_MAX_MARKETS, SEPARATOR } from "./constants";
import {
  INVEST_SHARE_MODE,
  INVEST_SHARE_OPTIONS,
  availableInvestShareMarketIds,
  buildInvestPreviewText,
  buildInvestShareText,
  findInvestShareCombo,
  findInvestShareMarket,
  investSharePair,
  investShareTargetKey,
  investShareTargetLabel,
  isInvestShareOption,
  type InvestShareOverviewResponse,
  type InvestShareRow,
} from "./investShare";
import type { MarketOption, PickItem, ShareOption, ShareResponse, ShareRow } from "./types";
import {
  buildPreviewText,
  buildShareText,
  displayMode,
  fetchJson,
  isRekapBadge,
  marketKey,
  marketLabel,
  marketOptionRow,
  optionSort,
  outputKey,
  outputLabel,
  targetKey,
  targetLabel,
  uniqueBy,
} from "./utils";

type Step = 1 | 2 | 3;

type InvestGenerationResult = {
  rows: InvestShareRow[];
  failedMarkets: string[];
};

function optionModeKey(option: ShareOption | null) {
  if (isInvestShareOption(option)) return INVEST_SHARE_MODE;
  return option ? displayMode(option) : "";
}

function optionLabelMode(option: ShareOption) {
  if (isInvestShareOption(option)) return "Invest";
  const mode = displayMode(option);
  return MODE_LABEL[mode] || mode.toUpperCase();
}

function optionMatchesMode(option: ShareOption, mode: string) {
  return optionModeKey(option) === mode;
}

function optionTargetKey(option: ShareOption) {
  return isInvestShareOption(option) ? investShareTargetKey(option) : targetKey(option);
}

function optionTargetLabel(option: ShareOption) {
  return isInvestShareOption(option) ? investShareTargetLabel(option) : targetLabel(option);
}

function optionOutputKey(option: ShareOption) {
  return isInvestShareOption(option) ? "invest_lines" : outputKey(option);
}

function optionOutputLabel(option: ShareOption) {
  return isInvestShareOption(option) ? "Angka Jadi" : outputLabel(option);
}

function shareOptionSort(a: ShareOption, b: ShareOption) {
  const rank = (option: ShareOption) => {
    if (isRekapBadge(option)) return 0;
    if (isInvestShareOption(option)) return 1;
    return 2;
  };

  const rankDiff = rank(a) - rank(b);
  if (rankDiff !== 0) return rankDiff;

  if (isInvestShareOption(a) && isInvestShareOption(b)) {
    const pairOrder = { depan: 1, tengah: 2, belakang: 3, "3d": 4 } as const;
    return pairOrder[investSharePair(a)] - pairOrder[investSharePair(b)];
  }

  return optionSort(a, b);
}

function firstSorted(options: ShareOption[]) {
  return [...options].sort(shareOptionSort)[0] || null;
}

function rowId(row: ShareRow) {
  return String(row.marketId || "").toLowerCase();
}

function orderRowsByIds(rows: ShareRow[], ids: string[]) {
  const byId = new Map(rows.map((row) => [rowId(row), row]));
  return ids.map((id) => byId.get(id.toLowerCase())).filter(Boolean) as ShareRow[];
}

function pickerIcon(group: string, item: PickItem): LucideIcon {
  const key = item.key.toLowerCase();
  const label = item.label.toLowerCase();

  if (group === "Jenis") {
    if (key === "rekap_badge") return BadgeCheck;
    if (key === INVEST_SHARE_MODE) return Coins;
    if (key === "ai") return Activity;
    if (key === "bbfs") return Grid3X3;
    if (key === "mati") return ShieldAlert;
    if (key === "jumlah") return Hash;
    if (key === "shio") return Gauge;
  }

  if (group === "Target") {
    if (label.includes("depan")) return PanelLeft;
    if (label.includes("tengah")) return MoveHorizontal;
    if (label.includes("belakang")) return PanelRight;
    if (label.includes("3d")) return Layers3;
    if (label.includes("4d")) return Boxes;
    return BadgeCheck;
  }

  if (label.includes("ganjil") || label.includes("genap")) return Binary;
  if (label.includes("besar") || label.includes("kecil")) return Scale;
  if (label.includes("ggbk")) return Combine;
  if (label.includes("badge")) return BadgeCheck;
  if (label.includes("angka jadi")) return Coins;
  return Hash;
}

function StepButton({
  number,
  title,
  active,
  complete,
  disabled,
  onClick,
}: {
  number: Step;
  title: string;
  active: boolean;
  complete: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`pressable min-w-0 flex-1 rounded-2xl border px-2 py-2.5 text-center disabled:pointer-events-none disabled:opacity-40 ${
        active ? "accent-bg-soft accent-border" : "depth-3 border-border-soft"
      }`}
    >
      <span
        className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full border text-[10px] lg:text-xs font-black ${
          active || complete
            ? "accent-bg-soft accent-border accent-text"
            : "border-border-soft text-text-soft"
        }`}
      >
        {complete && !active ? <Check size={12} strokeWidth={3} /> : number}
      </span>
      <span
        className={`mt-1.5 block truncate text-[9px] lg:text-xs font-black uppercase tracking-wide ${
          active ? "text-text" : "text-text-soft"
        }`}
      >
        {title}
      </span>
    </button>
  );
}

function SectionHeading({
  number,
  title,
  subtitle,
}: {
  number: Step;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="accent-bg-soft accent-border accent-text flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-black">
        {number}
      </span>
      <div className="min-w-0">
        <h2 className="display text-sm text-text">{title}</h2>
        <p className="mt-1 text-[10px] lg:text-xs font-semibold leading-4 text-text-soft">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

function ActionButton({
  children,
  primary,
  disabled,
  onClick,
  feedback,
}: {
  children: ReactNode;
  primary?: boolean;
  disabled?: boolean;
  onClick: () => void;
  feedback?: "success";
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-motion-feedback={feedback}
      className={`pressable flex min-h-12 items-center justify-center gap-2 rounded-2xl border px-4 text-[11px] lg:text-[13px] font-black uppercase tracking-wide disabled:pointer-events-none disabled:opacity-45 ${
        primary
          ? "depth-accent accent-border accent-text"
          : "depth-3 border-border-soft text-text-muted hover:border-border"
      }`}
    >
      {children}
    </button>
  );
}

export function SharePrediksiClient({ onOpenAngkaJadi }: { onOpenAngkaJadi?: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [markets, setMarkets] = useState<ShareRow[]>([]);
  const [options, setOptions] = useState<ShareOption[]>([]);
  const [selectedOption, setSelectedOption] = useState<ShareOption | null>(REKAP_BADGE_OPTION);
  const [selectedSeparator, setSelectedSeparator] = useState(SEPARATOR);
  const [marketSearch, setMarketSearch] = useState("");
  const [rows, setRows] = useState<ShareRow[]>([]);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [investOverview, setInvestOverview] = useState<InvestShareOverviewResponse | null>(null);
  const [loadingInvestOverview, setLoadingInvestOverview] = useState(false);
  const [loadingMarkets, setLoadingMarkets] = useState(true);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingRows, setLoadingRows] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);

  const allOptions = useMemo(
    () =>
      uniqueBy(
        [REKAP_BADGE_OPTION, ...INVEST_SHARE_OPTIONS, ...options].sort(shareOptionSort),
        (option) => option.key,
      ),
    [options],
  );

  const selectedMode = optionModeKey(selectedOption);
  const selectedTarget = selectedOption ? optionTargetKey(selectedOption) : "";
  const selectedOutput = selectedOption ? optionOutputKey(selectedOption) : "";
  const rekapBadgeSelected = isRekapBadge(selectedOption);
  const investSelected = isInvestShareOption(selectedOption);
  const activeInvestPair = investSharePair(selectedOption);

  const selectedMarketRows = useMemo(() => {
    const byKey = new Map(markets.map((row) => [marketKey(row), row]));
    return Array.from(selected)
      .map((key) => byKey.get(key))
      .filter(Boolean) as ShareRow[];
  }, [markets, selected]);

  const selectedIds = useMemo(
    () => selectedMarketRows.map((row) => String(row.marketId)).filter(Boolean),
    [selectedMarketRows],
  );

  const marketChoices = useMemo(() => {
    if (!investSelected) return markets;
    const availableIds = availableInvestShareMarketIds(investOverview, activeInvestPair);
    return markets.filter((row) =>
      availableIds.has(
        String(row.marketId || "")
          .trim()
          .toLowerCase(),
      ),
    );
  }, [activeInvestPair, investOverview, investSelected, markets]);

  const filteredMarkets = useMemo(() => {
    const query = marketSearch.trim().toLowerCase();
    if (!query) return marketChoices;
    return marketChoices.filter((row) => {
      const id = String(row.marketId || "").toLowerCase();
      const label = marketLabel(row).toLowerCase();
      return id.includes(query) || label.includes(query);
    });
  }, [marketChoices, marketSearch]);

  const jenisItems = useMemo<PickItem[]>(
    () =>
      uniqueBy(allOptions, optionModeKey).map((option) => ({
        key: optionModeKey(option),
        label: optionLabelMode(option),
      })),
    [allOptions],
  );

  const targetItems = useMemo<PickItem[]>(
    () =>
      uniqueBy(
        allOptions.filter((option) => optionMatchesMode(option, selectedMode)),
        optionTargetKey,
      ).map((option) => ({
        key: optionTargetKey(option),
        label: optionTargetLabel(option) || "Semua Posisi",
      })),
    [allOptions, selectedMode],
  );

  const outputItems = useMemo<PickItem[]>(
    () =>
      uniqueBy(
        allOptions.filter(
          (option) =>
            optionMatchesMode(option, selectedMode) && optionTargetKey(option) === selectedTarget,
        ),
        optionOutputKey,
      ).map((option) => ({ key: optionOutputKey(option), label: optionOutputLabel(option) })),
    [allOptions, selectedMode, selectedTarget],
  );

  const selectedRows = useMemo(
    () => rows.filter((row) => selected.has(marketKey(row))),
    [rows, selected],
  );

  const shareText = useMemo(
    () =>
      investSelected
        ? buildInvestShareText(selectedRows)
        : buildShareText(selectedOption, selectedRows, selectedSeparator || SEPARATOR),
    [investSelected, selectedOption, selectedRows, selectedSeparator],
  );

  const previewText = useMemo(
    () =>
      investSelected
        ? buildInvestPreviewText(selectedRows)
        : buildPreviewText(selectedOption, selectedRows, selectedSeparator || SEPARATOR),
    [investSelected, selectedOption, selectedRows, selectedSeparator],
  );

  useEffect(() => {
    let active = true;
    setLoadingMarkets(true);
    setError("");

    fetchJson<MarketOption[]>("/api/markets")
      .then((items) => {
        if (!active) return;
        setMarkets(items.map(marketOptionRow).filter((row) => row.marketId));
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Gagal memuat pasaran.");
      })
      .finally(() => {
        if (active) setLoadingMarkets(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingOptions(true);

    fetchJson<ShareOption[]>("/api/share-predictions/options")
      .then((items) => {
        if (!active) return;
        setOptions(items.sort(optionSort));
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Gagal memuat pilihan prediksi.");
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!investSelected || investOverview) return;

    let active = true;
    setLoadingInvestOverview(true);
    setError("");

    fetchJson<InvestShareOverviewResponse>("/api/invest")
      .then((data) => {
        if (active) setInvestOverview(data);
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "Gagal memuat rekomendasi INVEST.");
      })
      .finally(() => {
        if (active) setLoadingInvestOverview(false);
      });

    return () => {
      active = false;
    };
  }, [investOverview, investSelected]);

  function resetResult() {
    setRows([]);
    setCopied(false);
    setNotice("");
  }

  function chooseOption(next: ShareOption) {
    setSelectedOption(next);
    setSelected(new Set());
    setMarketSearch("");
    setError("");
    resetResult();
  }

  function chooseJenis(key: string) {
    const next = firstSorted(allOptions.filter((option) => optionMatchesMode(option, key)));
    if (next) chooseOption(next);
  }

  function chooseTarget(key: string) {
    const next = firstSorted(
      allOptions.filter(
        (option) => optionMatchesMode(option, selectedMode) && optionTargetKey(option) === key,
      ),
    );
    if (next) chooseOption(next);
  }

  function chooseOutput(key: string) {
    const next = firstSorted(
      allOptions.filter(
        (option) =>
          optionMatchesMode(option, selectedMode) &&
          optionTargetKey(option) === selectedTarget &&
          optionOutputKey(option) === key,
      ),
    );
    if (next) chooseOption(next);
  }

  function chooseSeparator(value: string) {
    setSelectedSeparator(value);
    setCopied(false);
  }

  function toggle(row: ShareRow) {
    const key = marketKey(row);
    if (!key) return;

    resetResult();
    setError("");
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
        return next;
      }

      if (rekapBadgeSelected && next.size >= REKAP_MAX_MARKETS) {
        setError(`Rekap Badge maksimal ${REKAP_MAX_MARKETS} pasaran sekali generate.`);
        return next;
      }

      next.add(key);
      return next;
    });
  }

  function selectQuick() {
    resetResult();
    setError("");
    const limit = rekapBadgeSelected ? REKAP_MAX_MARKETS : filteredMarkets.length;
    setSelected(new Set(filteredMarkets.slice(0, limit).map(marketKey).filter(Boolean)));
  }

  function clearAll() {
    resetResult();
    setSelected(new Set());
    setError("");
  }

  function openMarketsStep() {
    if (!selectedOption) {
      setError("Pilih jenis prediksi dulu.");
      return;
    }
    if (investSelected && loadingInvestOverview) {
      setError("Rekomendasi INVEST masih dimuat.");
      return;
    }
    if (investSelected && !investOverview) {
      setError("Rekomendasi INVEST belum tersedia.");
      return;
    }

    setError("");
    setStep(2);
  }

  async function generateInvestMarket(marketId: string): Promise<InvestShareRow> {
    const market = findInvestShareMarket(investOverview, marketId);
    const topCombo = findInvestShareCombo(market, activeInvestPair);
    if (!market || !topCombo) {
      throw new Error("Kandidat INVEST aktif tidak ditemukan.");
    }

    const endpoint =
      activeInvestPair === "3d" ? "/api/invest/angka-jadi-3d" : "/api/invest/angka-jadi";
    const payload =
      activeInvestPair === "3d"
        ? { marketId, filters: topCombo.combo.filters }
        : { marketId, pair: activeInvestPair, filters: topCombo.combo.filters };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok || !json.success) {
      throw new Error(json.error || "Gagal membuat angka jadi INVEST.");
    }

    const lines = Array.isArray(json.lines)
      ? json.lines.map((line: unknown) => String(line).trim()).filter(Boolean)
      : [];
    if (!lines.length) throw new Error("Angka jadi INVEST kosong.");

    const sourceRow = selectedMarketRows.find(
      (row) =>
        String(row.marketId || "")
          .trim()
          .toLowerCase() === marketId.trim().toLowerCase(),
    );

    return {
      marketId,
      marketName: market.marketName || sourceRow?.marketName || marketId,
      updatedAt: null,
      order: sourceRow?.order ?? null,
      baseResult: String(json.latest_result || ""),
      invest: {
        pair: activeInvestPair,
        pairLabel: topCombo.pairLabel || investShareTargetLabel(selectedOption),
        comboLabel: topCombo.combo.label,
        lineCount: lines.length,
        lines,
        latestResult: String(json.latest_result || ""),
        wins15: topCombo.combo.avgWins15,
      },
    };
  }

  async function generateInvest(): Promise<InvestGenerationResult> {
    const generatedRows: InvestShareRow[] = [];
    const failedMarkets: string[] = [];

    for (const marketId of selectedIds) {
      try {
        generatedRows.push(await generateInvestMarket(marketId));
      } catch {
        const sourceRow = selectedMarketRows.find(
          (row) =>
            String(row.marketId || "")
              .trim()
              .toLowerCase() === marketId.trim().toLowerCase(),
        );
        failedMarkets.push(
          marketLabel(
            sourceRow || { marketId, marketName: marketId, updatedAt: null, order: null },
          ),
        );
      }
    }

    return { rows: generatedRows, failedMarkets };
  }

  async function generate() {
    if (!selectedOption) return setError("Pilih jenis prediksi dulu.");
    if (!selectedIds.length) return setError("Pilih minimal satu pasaran.");
    if (isRekapBadge(selectedOption) && selectedIds.length > REKAP_MAX_MARKETS) {
      return setError(`Rekap Badge maksimal ${REKAP_MAX_MARKETS} pasaran sekali generate.`);
    }

    setLoadingRows(true);
    setRows([]);
    setCopied(false);
    setError("");
    setNotice("");

    try {
      if (investSelected) {
        const result = await generateInvest();
        if (!result.rows.length) throw new Error("Tidak ada Share INVEST yang berhasil dibuat.");
        setRows(result.rows);
        if (result.failedMarkets.length) {
          setNotice(
            `${result.rows.length} pasaran berhasil. Gagal: ${result.failedMarkets.join(", ")}.`,
          );
        }
        setStep(3);
        return;
      }

      if (isRekapBadge(selectedOption)) {
        const params = new URLSearchParams({
          limit: String(REKAP_MAX_MARKETS),
          marketIds: selectedIds.join(","),
        });
        const data = await fetchJson<ShareResponse>(
          `/api/share-predictions/rekap-badge?${params.toString()}`,
        );
        setRows(orderRowsByIds(data.rows || [], selectedIds));
        setStep(3);
        return;
      }

      const params = new URLSearchParams({
        mode: selectedOption.mode,
        param: String(selectedOption.param),
        targetPair: selectedOption.targetPair,
        analysisScope: selectedOption.analysisScope,
      });
      const data = await fetchJson<ShareResponse>(`/api/share-predictions?${params.toString()}`);
      setRows(orderRowsByIds(data.rows || [], selectedIds));
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal generate share prediksi.");
    } finally {
      setLoadingRows(false);
    }
  }

  async function copyText() {
    if (!shareText) return;
    try {
      await navigator.clipboard?.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("Gagal menyalin. Tekan lama preview lalu salin manual.");
    }
  }

  async function shareNow() {
    if (!shareText) return;
    if (navigator.share) {
      await navigator.share({ text: shareText });
      return;
    }
    await copyText();
  }

  const selectedTitle = selectedOption
    ? [
        optionLabelMode(selectedOption),
        optionTargetLabel(selectedOption),
        optionOutputLabel(selectedOption),
      ]
        .filter(Boolean)
        .join(" · ")
    : "Pilih prediksi";

  const fallback = selected.size
    ? "Belum ada hasil. Kembali ke pilihan pasaran lalu tekan Generate."
    : "Belum ada pasaran yang dipilih.";

  const countLabel = rekapBadgeSelected
    ? `${selected.size}/${REKAP_MAX_MARKETS}`
    : `${selected.size}`;

  const quickLabel = rekapBadgeSelected
    ? `Pilih ${REKAP_MAX_MARKETS} Pertama`
    : marketSearch
      ? "Pilih Hasil Cari"
      : "Pilih Semua";

  const description = investSelected
    ? "Pilih seluruh pasaran yang diinginkan, lalu sistem membuat Share INVEST secara otomatis."
    : rekapBadgeSelected
      ? `Maksimal ${REKAP_MAX_MARKETS} pasaran sekali generate.`
      : "Pilih format, pasaran, lalu buat teks siap dibagikan.";

  const canOpenResult = Boolean(shareText || rows.length);
  const loadingMarketChoices = loadingMarkets || (investSelected && loadingInvestOverview);
  const emptyMarketText = investSelected
    ? "Belum ada kandidat INVEST aktif untuk target ini."
    : marketSearch
      ? "Pasaran tidak ditemukan."
      : "Belum ada pasaran.";

  function renderPicker(
    label: string,
    items: PickItem[],
    activeKey: string,
    onPick: (key: string) => void,
  ) {
    if (!items.length) return null;

    return (
      <div className="mb-4 last:mb-0">
        <div className="mb-2 px-1 text-[10px] lg:text-xs font-black uppercase tracking-[0.18em] text-text-soft">
          {label}
        </div>
        <div className="share-picker grid grid-cols-2 gap-2 sm:grid-cols-3">
          {items.map((item) => {
            const active = item.key === activeKey;
            const Icon = pickerIcon(label, item);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onPick(item.key)}
                aria-pressed={active}
                className={`pressable flex min-h-[58px] items-center justify-center gap-2 rounded-2xl border px-3 py-2 text-center text-[11px] lg:text-[13px] font-black uppercase tracking-wide ${
                  active
                    ? "accent-bg-soft accent-border text-text"
                    : "depth-3 border-border-soft text-text-muted hover:border-border"
                }`}
              >
                <Icon
                  size={15}
                  strokeWidth={1.9}
                  className={active ? "text-accent" : "text-text-soft"}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
          {label === "Jenis" && onOpenAngkaJadi ? (
            <button
              type="button"
              onClick={onOpenAngkaJadi}
              className="pressable depth-3 flex min-h-[58px] items-center justify-center gap-2 rounded-2xl border border-border-soft px-3 py-2 text-center text-[11px] lg:text-[13px] font-black uppercase tracking-wide text-text-muted hover:border-border"
            >
              <Layers2 size={15} strokeWidth={1.9} className="text-text-soft" />
              <span>Rekap Angka Jadi</span>
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  function renderSeparatorInput() {
    return (
      <div className="mb-4 last:mb-0">
        <div className="mb-2 flex items-center gap-1.5 px-1 text-[10px] lg:text-xs font-black uppercase tracking-[0.18em] text-text-soft">
          <TextCursorInput size={13} /> Separator
        </div>
        <input
          type="text"
          value={selectedSeparator}
          maxLength={16}
          placeholder={SEPARATOR}
          onChange={(event: ChangeEvent<HTMLInputElement>) => chooseSeparator(event.target.value)}
          className="depth-3 min-h-12 w-full rounded-2xl border bg-transparent px-4 text-center text-sm font-black text-text outline-none transition-colors placeholder:text-text-soft focus:border-border-strong focus-visible:ring-2 focus-visible:ring-primary/40"
          aria-label="Separator share prediksi"
        />
        <p className="mt-2 px-1 text-center text-[10px] lg:text-xs font-bold text-text-soft">
          Bisa memakai simbol, emoji, koma, titik, slash, atau teks pendek.
        </p>
      </div>
    );
  }

  return (
    <div className="desktop-page-enter animate-rise pb-24 lg:pb-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => router.push("/")}
          className="pressable depth-3 inline-flex min-h-10 items-center gap-2 rounded-2xl border px-3 text-xs font-black uppercase tracking-wide text-text-muted hover:border-border"
        >
          <ArrowLeft size={15} /> Beranda
        </button>
        <span className="text-[10px] lg:text-xs font-black uppercase tracking-[0.18em] text-text-soft">
          Share Prediksi
        </span>
      </div>

      <section className="depth-accent mb-4 rounded-3xl border p-4">
        <div className="flex items-center gap-3">
          <span className="depth-3 accent-text flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border">
            <Share2 size={20} strokeWidth={1.9} />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="display text-xl text-text">Buat & Bagikan</h1>
            <p className="mt-1 text-[10px] lg:text-xs font-semibold leading-4 text-text-soft">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 lg:hidden">
          <StepButton
            number={1}
            title="Prediksi"
            active={step === 1}
            complete={step > 1}
            onClick={() => setStep(1)}
          />
          <StepButton
            number={2}
            title="Pasaran"
            active={step === 2}
            complete={step > 2}
            disabled={!selectedOption}
            onClick={() => setStep(2)}
          />
          <StepButton
            number={3}
            title="Hasil"
            active={step === 3}
            complete={false}
            disabled={!canOpenResult}
            onClick={() => setStep(3)}
          />
        </div>

        <ol className="mt-4 hidden items-center gap-2 lg:flex" aria-label="Langkah pembuatan share">
          {[
            { label: "Prediksi", done: Boolean(selectedOption), current: !selectedOption },
            { label: "Pasaran", done: rows.length > 0, current: Boolean(selectedOption) && rows.length === 0 },
            { label: "Hasil", done: false, current: rows.length > 0 },
          ].map((item, index) => (
            <li key={item.label} className="flex items-center gap-2" aria-current={item.current ? "step" : undefined}>
              {index > 0 ? <span className="h-px w-8 bg-white/10" /> : null}
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-black ${
                  item.done
                    ? "accent-bg-soft accent-border accent-text"
                    : item.current
                      ? "border-primary bg-primary text-white"
                      : "border-border-soft text-text-soft"
                }`}
              >
                {item.done ? <Check size={13} strokeWidth={3} /> : index + 1}
              </span>
              <span className={`text-xs font-semibold ${item.done || item.current ? "text-text" : "text-text-soft"}`}>
                {item.label}
              </span>
            </li>
          ))}
          <li className="ml-auto text-xs text-text-soft">Semua panel tampil di desktop — isi dari kiri ke kanan.</li>
        </ol>
      </section>

      {error ? (
        <div className="mb-4 rounded-2xl border border-danger/30 bg-danger/10 p-3.5 text-center text-xs font-bold text-danger">
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className="accent-bg-soft accent-border mb-4 rounded-2xl border p-3.5 text-center text-xs font-bold text-text-muted">
          {notice}
        </div>
      ) : null}

      <div className="share-workspace">
        <section
          data-active={step === 1}
          className="share-step share-settings animate-soft-pop depth-1 rounded-3xl border p-4"
        >
          <fieldset disabled={loadingRows} className="min-w-0">
            <SectionHeading
              number={1}
              title="Pilih Prediksi"
              subtitle="Tentukan jenis, target, dan output yang akan dibagikan."
            />

            {loadingOptions ? (
              <div className="depth-3 flex min-h-24 items-center justify-center rounded-2xl border text-text-soft">
                <Loader2 size={18} className="animate-spin" />
              </div>
            ) : (
              <>
                {renderPicker("Jenis", jenisItems, selectedMode, chooseJenis)}
                {renderPicker("Target", targetItems, selectedTarget, chooseTarget)}
                {renderPicker("Output", outputItems, selectedOutput, chooseOutput)}
                {rekapBadgeSelected || investSelected ? null : renderSeparatorInput()}
              </>
            )}

            <div className="accent-bg-soft accent-border mt-4 rounded-2xl border px-3 py-3 text-center">
              <p className="text-[9px] lg:text-xs font-black uppercase tracking-wide text-text-soft">
                Pilihan aktif
              </p>
              <p className="accent-text mt-1 text-[11px] lg:text-[13px] font-black uppercase tracking-wide">
                {selectedTitle}
              </p>
            </div>

            <button
              type="button"
              onClick={openMarketsStep}
              disabled={
                !selectedOption || loadingOptions || (investSelected && loadingInvestOverview)
              }
              className="pressable depth-accent accent-border accent-text mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border px-4 text-xs font-black uppercase tracking-wide disabled:opacity-45 lg:hidden"
            >
              {investSelected && loadingInvestOverview ? (
                <Loader2 size={16} className="animate-spin" />
              ) : null}
              Lanjut Pilih Pasaran <ChevronRight size={16} />
            </button>
          </fieldset>
        </section>

        <div data-active={step === 2} className="share-step share-markets">
          <section className="animate-soft-pop depth-1 rounded-3xl border p-4">
            <fieldset disabled={loadingRows} className="min-w-0">
              <SectionHeading
                number={2}
                title="Pilih Pasaran"
                subtitle={`${selectedTitle} · ${countLabel} dipilih`}
              />

              <div className="relative mb-3">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-soft"
                />
                <input
                  type="text"
                  value={marketSearch}
                  onChange={(event) => setMarketSearch(event.target.value)}
                  placeholder="Cari pasaran…"
                  className="depth-3 h-12 w-full rounded-2xl border bg-transparent pl-11 pr-11 text-sm font-bold text-text outline-none placeholder:text-text-soft focus:border-border-strong focus-visible:ring-2 focus-visible:ring-primary/40"
                />
                {marketSearch ? (
                  <button
                    type="button"
                    onClick={() => setMarketSearch("")}
                    className="pressable absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-text-soft hover:bg-white/[0.06]"
                    aria-label="Hapus pencarian pasaran"
                  >
                    <X size={16} />
                  </button>
                ) : null}
              </div>

              <div className="mb-3 grid grid-cols-2 gap-2">
                <ActionButton
                  onClick={selectQuick}
                  disabled={loadingMarketChoices || filteredMarkets.length === 0}
                >
                  <ListChecks size={15} /> {quickLabel}
                </ActionButton>
                <ActionButton onClick={clearAll} disabled={selected.size === 0}>
                  <Eraser size={15} /> Kosongkan
                </ActionButton>
              </div>

              {loadingMarketChoices ? (
                <div className="depth-3 flex min-h-32 items-center justify-center rounded-2xl border text-text-soft">
                  <Loader2 size={18} className="animate-spin" />
                </div>
              ) : filteredMarkets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border-soft px-4 py-10 text-center text-xs font-bold text-text-muted">
                  {emptyMarketText}
                </div>
              ) : (
                <div className="share-market-list grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {filteredMarkets.map((row) => {
                    const key = marketKey(row);
                    const active = selected.has(key);
                    return (
                      <button
                        key={key || marketLabel(row)}
                        type="button"
                        onClick={() => toggle(row)}
                        aria-pressed={active}
                        title={marketLabel(row)}
                        className={`pressable relative flex min-h-[60px] items-center justify-center rounded-2xl border px-3 py-2.5 text-center ${
                          active
                            ? "accent-bg-soft accent-border"
                            : "depth-3 border-border-soft hover:border-border"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`share-market-check h-4 w-4 items-center justify-center rounded-full ${active ? "absolute right-1.5 top-1.5 flex bg-primary text-white" : "hidden border border-border lg:flex"}`}
                        >
                          {active ? <Check size={10} strokeWidth={3.2} /> : null}
                        </span>
                        <span className="line-clamp-2 text-[10px] lg:text-xs font-black leading-4 tracking-wide text-text">
                          {marketLabel(row)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </fieldset>
          </section>

          <div className="sticky bottom-3 z-30 mt-3 grid grid-cols-[0.8fr_1.2fr] gap-2 rounded-3xl border border-border-soft bg-bg-deep/90 p-2.5 shadow-2xl backdrop-blur-xl lg:grid-cols-1">
            <div className="lg:hidden">
              <ActionButton onClick={() => setStep(1)}>
                <ArrowLeft size={15} /> Ubah
              </ActionButton>
            </div>
            <ActionButton
              primary
              onClick={() => void generate()}
              disabled={
                loadingRows ||
                selected.size === 0 ||
                !selectedOption ||
                loadingOptions ||
                loadingMarketChoices
              }
            >
              {loadingRows ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <WandSparkles size={16} />
              )}
              {loadingRows ? "Membuat…" : `Generate (${selected.size})`}
            </ActionButton>
          </div>
        </div>

        <section
          data-active={step === 3}
          aria-busy={loadingRows}
          className="share-step share-preview animate-soft-pop depth-1 rounded-3xl border p-4"
        >
          <SectionHeading
            number={3}
            title="Hasil & Bagikan"
            subtitle={`${selectedTitle} · ${rows.length || selected.size} pasaran`}
          />

          <pre className="depth-2 max-h-[52svh] min-h-[180px] overflow-y-auto whitespace-pre-wrap break-words rounded-2xl border p-4 font-mono text-[12px] font-bold leading-6 text-text">
            {loadingRows ? "Memuat hasil…" : previewText || fallback}
          </pre>

          {!loadingRows && rows.length > 0 && shareText !== previewText ? (
            <p className="mt-2 hidden text-xs leading-5 text-text-soft lg:block">
              Pratinjau dipotong untuk layar — tombol Copy/Share menyalin semua {rows.length} pasaran.
            </p>
          ) : null}

          <div className="mt-3 grid grid-cols-2 gap-2">
            <ActionButton feedback={copied ? "success" : undefined} onClick={() => void copyText()} disabled={!shareText || loadingRows}>
              {copied ? <Check size={16} /> : <ClipboardCopy size={16} />}
              {copied ? "Tersalin" : "Copy"}
            </ActionButton>
            <ActionButton
              primary
              onClick={() => void shareNow()}
              disabled={!shareText || loadingRows}
            >
              <Share2 size={16} /> Share
            </ActionButton>
          </div>

          <button
            type="button"
            onClick={() => setStep(2)}
            className="pressable mt-3 min-h-10 w-full rounded-2xl text-[10px] lg:text-xs font-black uppercase tracking-wide text-text-soft hover:bg-white/[0.04] hover:text-text lg:hidden"
          >
            Ubah Pilihan Pasaran
          </button>
        </section>
      </div>
    </div>
  );
}
