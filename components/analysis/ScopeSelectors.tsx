"use client";

import {
  Boxes,
  Layers3,
  MoveHorizontal,
  PanelLeft,
  PanelRight,
  type LucideIcon,
} from "lucide-react";
import {
  CUSTOM_FOCUS_OPTIONS,
  customFocusSubtitle,
  type BBFSAnalysisScope,
  type CustomFocus,
  type TargetPair,
} from "@/lib/analysis/customDigit";

export type AnalysisScope = "default" | BBFSAnalysisScope;

type ScopeOption = {
  key: Exclude<AnalysisScope, "default">;
  title: string;
  subtitle: string;
  Icon: LucideIcon;
};

export const TARGET_PAIR_OPTIONS: Array<{
  key: TargetPair;
  title: string;
  subtitle: string;
  Icon: LucideIcon;
}> = [
  { key: "depan", title: "2D DEPAN", subtitle: "AS - KOP", Icon: PanelLeft },
  { key: "tengah", title: "2D TENGAH", subtitle: "KOP - KEPALA", Icon: MoveHorizontal },
  { key: "belakang", title: "2D BELAKANG", subtitle: "KEPALA - EKOR", Icon: PanelRight },
];

export const BBFS_SCOPE_OPTIONS: ScopeOption[] = [
  { key: "2d_depan", title: "2D DEPAN", subtitle: "AS - KOP", Icon: PanelLeft },
  { key: "2d_tengah", title: "2D TENGAH", subtitle: "KOP - KEPALA", Icon: MoveHorizontal },
  { key: "2d_belakang", title: "2D BELAKANG", subtitle: "KEPALA - EKOR", Icon: PanelRight },
  { key: "3d", title: "3D", subtitle: "KOP - KEPALA - EKOR", Icon: Layers3 },
  { key: "4d", title: "4D", subtitle: "AS - KOP - KEPALA - EKOR", Icon: Boxes },
];

export const AI_SCOPE_OPTIONS: ScopeOption[] = [
  { key: "2d_depan", title: "2D DEPAN", subtitle: "AS - KOP", Icon: PanelLeft },
  { key: "2d_tengah", title: "2D TENGAH", subtitle: "KOP - KEPALA", Icon: MoveHorizontal },
  { key: "2d_belakang", title: "2D BELAKANG", subtitle: "KEPALA - EKOR", Icon: PanelRight },
  { key: "3d", title: "3D", subtitle: "KOP - KEPALA - EKOR", Icon: Layers3 },
  { key: "4d", title: "4D", subtitle: "AS - KOP - KEPALA - EKOR", Icon: Boxes },
];

export const VALID_TARGET_PAIRS: TargetPair[] = ["depan", "tengah", "belakang"];

export function targetPairLabel(pair: TargetPair | null) {
  if (!pair) return "";
  const option = TARGET_PAIR_OPTIONS.find((item) => item.key === pair);
  return option ? `${option.title} · ${option.subtitle}` : "";
}

export function analysisScopeLabel(scope: AnalysisScope | null) {
  if (!scope || scope === "default") return "";
  const option = BBFS_SCOPE_OPTIONS.find((item) => item.key === scope);
  return option ? `${option.title} · ${option.subtitle}` : "";
}

type SelectOption = {
  key: string;
  title: string;
  subtitle: string;
  Icon: LucideIcon;
};

function focusIcon(key: CustomFocus): LucideIcon {
  if (key === "depan") return PanelLeft;
  if (key === "tengah") return MoveHorizontal;
  if (key === "belakang") return PanelRight;
  if (key === "3d") return Layers3;
  return Boxes;
}

function SelectorPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="animate-soft-pop depth-1 mt-4 space-y-4 rounded-3xl border p-4 lg:p-3" role="group" aria-label={title}>
      <div className="text-center lg:text-left">
        <div className="display accent-text text-sm">{title}</div>
        <p className="mt-1.5 text-xs font-medium text-text-muted">{subtitle}</p>
      </div>
      <div className="grid grid-cols-1 gap-3">{children}</div>
    </div>
  );
}

function SelectorButton({
  option,
  onClick,
  index = 0,
}: {
  option: SelectOption;
  onClick: () => void;
  index?: number;
}) {
  const { Icon } = option;

  return (
    <button
      type="button"
      onClick={onClick}
      className="pressable animate-soft-pop depth-3 accent-text group relative flex min-h-[74px] w-full items-center gap-3 rounded-3xl border px-4 py-3 text-left hover:border-border hover:bg-white/[0.06] lg:min-h-[56px] lg:py-2"
      style={{ animationDelay: `${Math.min(index, 8) * 26}ms` }}
    >
      <span className="depth-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-transform duration-150 group-hover:scale-[1.04] lg:h-10 lg:w-10">
        <Icon size={21} strokeWidth={1.9} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="display block text-[15px]">{option.title}</span>
        <span className="mt-1.5 block text-[11px] lg:text-[13px] font-bold uppercase tracking-wide text-text-muted">
          {option.subtitle}
        </span>
      </span>
    </button>
  );
}

export function TargetPairSelector({ onSelect }: { onSelect: (pair: TargetPair) => void }) {
  return (
    <SelectorPanel title="Pilih Fokus 2D" subtitle="Pilih posisi angka yang mau dianalisa.">
      {TARGET_PAIR_OPTIONS.map((o, index) => (
        <SelectorButton key={o.key} option={o} onClick={() => onSelect(o.key)} index={index} />
      ))}
    </SelectorPanel>
  );
}

export function BBFSScopeSelector({
  onSelect,
}: {
  onSelect: (scope: Exclude<AnalysisScope, "default">) => void;
}) {
  return (
    <SelectorPanel title="Pilih Jenis BBFS" subtitle="Pilih target backtest BBFS.">
      {BBFS_SCOPE_OPTIONS.map((o, index) => (
        <SelectorButton key={o.key} option={o} onClick={() => onSelect(o.key)} index={index} />
      ))}
    </SelectorPanel>
  );
}

export function AIScopeSelector({
  onSelect,
}: {
  onSelect: (scope: Exclude<AnalysisScope, "default">) => void;
}) {
  return (
    <SelectorPanel title="Pilih Jenis Angka Ikut" subtitle="Pilih target AI yang mau dianalisa.">
      {AI_SCOPE_OPTIONS.map((o, index) => (
        <SelectorButton key={o.key} option={o} onClick={() => onSelect(o.key)} index={index} />
      ))}
    </SelectorPanel>
  );
}

export function RekapFocusSelector({ onSelect }: { onSelect: (focus: CustomFocus) => void }) {
  return (
    <SelectorPanel title="Pilih Jenis Rekap" subtitle="Pilih dulu jenis line yang mau dibuat.">
      {CUSTOM_FOCUS_OPTIONS.map((item, index) => (
        <SelectorButton
          key={item.key}
          option={{
            key: item.key,
            title: item.title,
            subtitle: customFocusSubtitle(item.key),
            Icon: focusIcon(item.key),
          }}
          onClick={() => onSelect(item.key)}
          index={index}
        />
      ))}
    </SelectorPanel>
  );
}
