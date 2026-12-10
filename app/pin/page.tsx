"use client";

import { FormEvent, useState } from "react";
import { safeNextPath } from "@/lib/shared/safeNextPath";

const DEVICE_KEY = "analisa_device_id";
const ADMIN_CONTACT_URL = process.env.NEXT_PUBLIC_ADMIN_CONTACT_URL || "https://wa.me/6285119341538";
const ADMIN_CONTACT_MESSAGE = "Halo Admin, saya ingin meminta kode akses Analisa Angka.";

function getDeviceId() {
  if (typeof window === "undefined") return "";

  const existing = window.localStorage.getItem(DEVICE_KEY);
  if (existing) return existing;

  const next = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  window.localStorage.setItem(DEVICE_KEY, next);
  return next;
}

function deviceName() {
  if (typeof navigator === "undefined") return "Unknown Device";
  return navigator.userAgent.slice(0, 150);
}

function nextPathAfterLogin() {
  if (typeof window === "undefined") return "/";

  const params = new URLSearchParams(window.location.search);
  return safeNextPath(params.get("next"), "/");
}

function adminContactUrl() {
  if (!ADMIN_CONTACT_URL) return "";

  try {
    const url = new URL(ADMIN_CONTACT_URL);
    url.searchParams.set("text", ADMIN_CONTACT_MESSAGE);
    return url.toString();
  } catch {
    const separator = ADMIN_CONTACT_URL.includes("?") ? "&" : "?";
    return `${ADMIN_CONTACT_URL}${separator}text=${encodeURIComponent(ADMIN_CONTACT_MESSAGE)}`;
  }
}

function AdminContactLink() {
  const contactUrl = adminContactUrl();

  if (!contactUrl) {
    return <p className="text-center text-xs font-bold text-text-muted">Belum punya kode akses? Hubungi admin.</p>;
  }

  return (
    <div className="text-center">
      <p className="text-xs font-bold text-text-muted">Belum punya kode akses?</p>
      <a
        href={contactUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center justify-center rounded-2xl border border-border px-4 py-3 text-xs font-black uppercase tracking-wide text-text transition hover:border-accent hover:text-accent"
      >
        Hubungi Admin
      </a>
    </div>
  );
}

export default function PinPage() {
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const clean = pin.replace(/\D/g, "").slice(0, 8);
    if (clean.length !== 8) {
      setError("Kode akses harus 8 digit.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/pin/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: clean, device_id: getDeviceId(), device_name: deviceName() }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        setError(data.error || "Kode akses tidak bisa digunakan.");
        return;
      }

      window.location.replace(nextPathAfterLogin());
    } catch {
      setError("Gagal memeriksa kode akses.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[100svh] items-start justify-center px-4 pb-8 pt-10 sm:pt-14">
      <section className="w-full max-w-md rounded-[2rem] border border-border bg-surface p-6 shadow-2xl lg:max-w-lg lg:p-8">
        <div className="mb-6 text-center">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-accent">Akses Aplikasi</p>
          <h1 className="mt-3 text-3xl font-black text-text">Masuk Analisa Angka</h1>
          <p className="mt-2 text-sm font-semibold text-text-muted">Masukkan kode akses 8 digit dari admin.</p>
        </div>

        <form className="space-y-4" onSubmit={submit}>
          <div>
            <label htmlFor="pin" className="mb-2 block text-xs font-black uppercase tracking-wide text-text-muted">
              Kode Akses
            </label>
            <input
              id="pin"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="0000-0000"
              value={pin}
              maxLength={9}
              onChange={(event) => {
                const clean = event.target.value.replace(/\D/g, "").slice(0, 8);
                const formatted = clean.length > 4 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean;
                setPin(formatted);
              }}
              className="w-full rounded-2xl border border-border bg-bg px-4 py-4 text-center text-2xl font-black tracking-[0.18em] text-text outline-none transition focus:border-accent"
            />
          </div>

          {error ? (
            <div className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-center text-sm font-bold text-danger">
              {error}
            </div>
          ) : null}

          <button
            className="w-full rounded-2xl bg-accent px-4 py-4 text-sm font-black uppercase tracking-wide text-bg transition disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? "Memeriksa Kode..." : "Lanjutkan"}
          </button>
        </form>

        <div className="mt-5 border-t border-border pt-5">
          <AdminContactLink />
        </div>
      </section>
    </main>
  );
}
