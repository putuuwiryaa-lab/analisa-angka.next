import type { ReactNode } from "react";
import { Binary, Combine, Hash, Scale, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { MiniLabel } from "./Shared";
import type { RecommendationBadge } from "@/lib/analysis/recommendations";

function optionIcon(label: string): LucideIcon {
  const normalized = label.trim().toUpperCase();
  if (normalized.includes("GENAP GANJIL") || normalized.includes("GANJIL GENAP")) return Binary;
  if (normalized.includes("BESAR KECIL")) return Scale;
  if (normalized.includes("GGBK")) return Combine;
  return Hash;
}

export function CustomDigitOptionButton({
  active,
  label,
  onClick,
  extraClass = "",
  badge,
  disabled = false,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  extraClass?: string;
  badge?: RecommendationBadge;
  disabled?: boolean;
}) {
  const recommended = Boolean(badge);
  const numericLabel = /^\d+$/.test(label.trim());
  const Icon = optionIcon(label);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "pressable group relative flex min-h-[64px] items-center justify-center gap-2.5 rounded-2xl border px-3 py-2.5 text-center disabled:cursor-not-allowed disabled:opacity-50 lg:min-h-[52px]",
        badge && "pr-9",
        active
          ? "depth-accent accent-text"
          : recommended
            ? "depth-3 accent-text border-dashed hover:border-border hover:bg-white/[0.065]"
            : "depth-3 text-text-muted hover:border-border hover:bg-white/[0.055]",
        extraClass,
      )}
    >
      {badge && (
        <span
          aria-hidden="true"
          className="depth-2 absolute right-2 top-2 inline-flex h-6 min-w-6 items-center justify-center rounded-full border px-1 text-[13px] leading-none"
        >
          {badge === "fire" ? "🔥" : "👍"}
        </span>
      )}
      {badge && <span className="sr-only">(direkomendasikan)</span>}
      <span className="depth-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-transform duration-150 group-hover:scale-[1.05] lg:hidden">
        <Icon size={15} strokeWidth={1.9} aria-hidden="true" />
      </span>
      <span
        className={cn(
          "display min-w-0",
          numericLabel ? "text-lg leading-none" : "text-[12px] leading-4",
        )}
      >
        {label}
      </span>
    </button>
  );
}

export function CustomDigitSection({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <section
      className="animate-soft-pop depth-2 space-y-2 rounded-3xl border p-3"
      role="group"
      aria-label={typeof label === "string" ? label : undefined}
    >
      <MiniLabel>{label}</MiniLabel>
      {children}
    </section>
  );
}

export function ThreeColumnOptions({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-3 gap-2.5">{children}</div>;
}

export function SingleColumnOptions({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-2.5">{children}</div>;
}
