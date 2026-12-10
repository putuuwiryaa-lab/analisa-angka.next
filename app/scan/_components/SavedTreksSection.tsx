"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Check, CheckCircle2, Clock3, Copy, RefreshCw, Trash2 } from "lucide-react";
import {
  overallSavedScanSyncStatus,
  savedTrekSyncStatus,
  type SavedScanSyncInfo,
} from "@/lib/shared/saved-scan-sync";
import { isJalurMode, isShioMode } from "@/lib/shared/scan-mode";
import { formatSavedTrekCopyAll, formatScanCopyValues } from "@/lib/shared/scan-copy";
import { analysisTitle, displayDigits, savedDetail } from "../_lib";
import type { SavedGroup, SavedTrek } from "../_lib";

async function copyToClipboard(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // Use the browser fallback when clipboard permissions are denied.
    }
  }

  const textarea = document.createElement("textarea");
  try {
    textarea.value = value;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    if (!document.execCommand("copy")) throw new Error("Clipboard tidak tersedia.");
  } finally {
    textarea.remove();
  }
}

type Props = {
  total: number;
  hiddenCount?: number;
  groups: SavedGroup[];
  onView: (saved: SavedTrek) => void;
  onDelete: (id: string) => void;
  syncInfo: SavedScanSyncInfo;
  onRefresh: () => void;
};

export default function SavedTreksSection({
  total,
  hiddenCount = 0,
  groups,
  onView,
  onDelete,
  syncInfo,
  onRefresh,
}: Props) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState("");
  const allText = formatSavedTrekCopyAll(groups);
  const { refreshing, refreshError } = syncInfo;
  const overallStatus = overallSavedScanSyncStatus(
    groups.flatMap((group) => group.items),
    syncInfo,
  );
  const overallLabel = {
    syncing: "Memperbarui…",
    synced: "Sudah Terbaru",
    unchecked: "Belum Diperiksa",
    failed: "Gagal Memperbarui",
    legacy: "Perlu Simpan Ulang",
  }[overallStatus];
  const checkedTime = syncInfo.checkedAt
    ? new Date(syncInfo.checkedAt).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  useEffect(() => {
    if (!copiedKey) return;
    const timer = window.setTimeout(() => setCopiedKey(null), 1600);
    return () => window.clearTimeout(timer);
  }, [copiedKey]);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const timer = window.setTimeout(() => setConfirmDeleteId(null), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmDeleteId]);

  const statusCounts = groups
    .flatMap((group) => group.items)
    .reduce<Record<string, number>>((acc, item) => {
      const status = savedTrekSyncStatus(item, syncInfo);
      acc[status] = (acc[status] ?? 0) + 1;
      return acc;
    }, {});

  async function copyResult(value: string, key: string) {
    if (!value) return;
    try {
      await copyToClipboard(value);
      setCopiedKey(key);
      setCopyError("");
    } catch {
      setCopiedKey(null);
      setCopyError("Gagal menyalin trek. Periksa izin clipboard browser.");
    }
  }

  if (!total) {
    if (!hiddenCount) return null;
    return (
      <section aria-label="Trek tersimpan">
        <p className="rounded-2xl border border-dashed border-border-soft p-4 text-center text-xs font-bold text-text-muted">
          {hiddenCount} trek tersimpan di pasaran/mode lain — akan tampil di sini bila pasaran dan
          jenisnya sama. Trek tersebut tetap diperbarui di latar belakang.
        </p>
      </section>
    );
  }
  return (
    <section className="space-y-3" aria-label="Trek tersimpan">
      <div className="flex items-center gap-3 px-1">
        <span className="h-px flex-1 bg-border-soft" />
        <h2 className="text-sm font-black uppercase tracking-[0.12em] text-text">Trek Tersimpan</h2>
        <span className="rounded-full border border-border-soft px-3 py-1 text-xs font-black text-text-muted">
          {total} trek
        </span>
        <span className="h-px flex-1 bg-border-soft" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 lg:sticky lg:top-3 lg:z-10 lg:rounded-xl lg:bg-surface lg:py-2">
        <p
          role="status"
          aria-live="polite"
          className={`flex min-w-0 flex-1 items-center gap-1.5 text-[11px] font-bold ${
            overallStatus === "synced"
              ? "text-emerald-400"
              : overallStatus === "failed"
                ? "text-danger"
                : "text-text-soft"
          }`}
        >
          {overallStatus === "synced" ? (
            <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
          ) : overallStatus === "failed" || overallStatus === "legacy" ? (
            <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
          ) : (
            <Clock3 size={14} className="shrink-0" aria-hidden="true" />
          )}
          <span>
            {overallLabel}
            {overallStatus === "legacy" && statusCounts.unchecked ? ` · ${statusCounts.unchecked} belum diperiksa` : ""}
            {checkedTime && !refreshing ? ` · Dicek ${checkedTime}` : ""}
          </span>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void copyResult(allText, "all")}
            disabled={!allText}
            aria-label="Salin semua Trek Tersimpan yang ditampilkan"
            title="Salin semua Trek Tersimpan yang ditampilkan"
            className="pressable flex h-9 items-center gap-1.5 rounded-lg border border-primary/35 bg-primary/10 px-2.5 text-xs font-black text-primary-soft disabled:opacity-50 lg:h-11"
          >
            {copiedKey === "all" ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            {copiedKey === "all" ? (
              "Tersalin"
            ) : (
              <>
                Salin Semua <span className="hidden lg:inline">yang Ditampilkan</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="pressable flex h-9 items-center gap-1.5 rounded-lg border border-border-soft px-2.5 text-xs font-bold text-text-muted disabled:opacity-50 lg:h-11"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Memperbarui…" : "Perbarui"}
          </button>
        </div>
      </div>
      {refreshError ? (
        <p
          role="status"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs font-bold text-danger"
        >
          {refreshError}
        </p>
      ) : null}
      {copyError ? <p role="alert" className="px-1 text-xs font-bold text-danger">{copyError}</p> : null}
      <span role="status" className="sr-only">{copiedKey ? "Trek berhasil disalin." : ""}</span>
      {groups.map((group) => (
        <div key={group.key} className="depth-1 rounded-3xl border p-4">
          <p className="mb-3 text-xs font-bold leading-relaxed text-text-soft">
            <strong className="text-text">{group.marketName}</strong>
            {" · "}
            <strong className="text-text">
              {analysisTitle(group.scanMode, group.targetPos, group.target2D, group.target3D)}
            </strong>
            {` · ${group.digitCount} ${isJalurMode(group.scanMode) ? "jalur" : isShioMode(group.scanMode) ? "shio" : "digit"} · uji awal ${group.L || "-"} data, patah ${group.patah} · ${group.items.length} rumus`}
          </p>
          <div className="space-y-2">
            {group.items.map((saved) => {
              const status = savedTrekSyncStatus(saved, syncInfo);
              return (
              <article
                key={saved.id}
                className="render-lazy-card rounded-2xl border border-border-soft bg-white/[0.025] p-3"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="max-w-[7.5rem] shrink-0 truncate rounded-xl border border-border bg-white/[0.08] px-3 py-2 text-sm font-black text-text-muted lg:max-w-[10rem]"
                      title={saved.formula}
                    >
                      {saved.formula}
                    </span>
                    <p
                      className="num min-w-0 flex-1 truncate text-xl font-black tracking-[0.08em] text-accent lg:overflow-visible lg:whitespace-normal"
                      title={displayDigits(saved.predictionValues, saved.scanMode)}
                    >
                      {displayDigits(saved.predictionValues, saved.scanMode) || "—"}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onView(saved)}
                      className="pressable h-11 rounded-xl border border-primary/40 bg-primary/10 px-2.5 text-xs font-black text-primary-soft"
                    >
                      Lihat
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyResult(formatScanCopyValues(saved.predictionValues, saved.scanMode), `trek:${saved.id}`)}
                      disabled={!saved.predictionValues.length}
                      aria-label={`Salin trek ${saved.formula}`}
                      title={copiedKey === `trek:${saved.id}` ? "Tersalin" : "Salin hasil trek"}
                      className="pressable flex h-11 w-11 items-center justify-center rounded-xl border border-primary/40 bg-primary/10 text-primary-soft disabled:opacity-50"
                    >
                      {copiedKey === `trek:${saved.id}` ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirmDeleteId === saved.id) {
                          setConfirmDeleteId(null);
                          onDelete(saved.id);
                        } else {
                          setConfirmDeleteId(saved.id);
                        }
                      }}
                      className={
                        confirmDeleteId === saved.id
                          ? "pressable flex h-11 items-center justify-center rounded-xl border border-danger bg-danger px-3 text-xs font-black text-white"
                          : "pressable flex h-11 w-11 items-center justify-center rounded-xl border border-danger/25 bg-danger/10 text-danger"
                      }
                      aria-label={
                        confirmDeleteId === saved.id
                          ? `Konfirmasi hapus trek ${saved.formula}`
                          : `Hapus trek ${saved.formula}`
                      }
                    >
                      {confirmDeleteId === saved.id ? (
                        "Hapus?"
                      ) : (
                        <>
                          <Trash2 size={16} aria-hidden="true" />
                          <span className="sr-only">Hapus trek {saved.formula}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                {!saved.legacy ? (
                  <p className="mt-2 text-[11px] font-bold text-text-soft">
                    {saved.snapshotRows.length} evaluasi · result {saved.savedLatestDraw} · terakhir{" "}
                    {savedDetail(saved).rows.at(-1)?.status || "—"}
                  </p>
                ) : null}
                {saved.trackingError ? (
                  <p role="status" className="mt-2 text-xs font-bold text-danger">
                    {saved.trackingError}
                  </p>
                ) : null}
                <p
                  className={`mt-2 flex items-center gap-1.5 text-[11px] font-bold ${
                    status === "synced"
                      ? "text-emerald-400"
                      : status === "failed"
                        ? "text-danger"
                        : "text-text-soft"
                  }`}
                >
                  {status === "synced" ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : status === "failed" || status === "legacy" ? (
                    <AlertCircle size={13} aria-hidden="true" />
                  ) : (
                    <Clock3 size={13} aria-hidden="true" />
                  )}
                  {status === "synced"
                    ? "Sudah Terbaru"
                    : status === "syncing"
                      ? "Memperbarui…"
                      : status === "failed"
                        ? "Gagal Memperbarui"
                        : status === "legacy"
                          ? "Perlu Simpan Ulang: histori trek tidak lengkap"
                          : "Belum Diperiksa"}
                </p>
                {status === "legacy" ? (
                  <p className="mt-1 text-[10px] lg:text-xs font-bold text-text-soft">
                    Simpan ulang rumus dari Scan agar dapat mengikuti result terbaru.
                  </p>
                ) : null}
              </article>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
