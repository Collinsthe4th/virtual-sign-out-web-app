"use client";

import { useEffect, useState } from "react";
import { formatRemaining, type Bank } from "@/lib/shirt";

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function CopyButton({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        }
      }}
      className={`rounded-full bg-brand px-4 py-2 text-sm font-bold text-black transition hover:bg-brand-light active:scale-95 ${className}`}
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

export function BankCard({ bank, ownerName }: { bank: Bank; ownerName: string }) {
  return (
    <div className="rounded-3xl bg-gradient-to-br from-brand/20 to-brand/5 p-5 ring-1 ring-brand/30">
      <p className="text-sm font-semibold text-brand">Want to appreciate {ownerName} further? 💸</p>
      <p className="mt-1 text-sm text-white/70">Send a little something to celebrate their sign-out.</p>
      <div className="mt-4 rounded-2xl bg-black/40 p-4">
        <p className="text-xs uppercase tracking-wider text-white/50">{bank.bank_name}</p>
        <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-white">{bank.account_number}</p>
        <p className="mt-1 text-sm text-white/80">{bank.account_name}</p>
      </div>
      <CopyButton text={bank.account_number} label="Copy account number" className="mt-4 w-full" />
    </div>
  );
}

export function useNow(initial: number, everyMs = 30_000): number {
  const [now, setNow] = useState(initial);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

export function Remaining({ closesAt, now }: { closesAt: string; now: number }) {
  return <>{formatRemaining(Date.parse(closesAt) - now)}</>;
}

export function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent align-[-2px]" />;
}
