"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/dashboard/actions";

export function Menu({ loggedIn }: { loggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const item = "block rounded-xl px-4 py-3 text-sm font-semibold text-white/85 hover:bg-white/10 hover:text-white";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-white/15 hover:ring-white/30"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-ink-2 p-2 shadow-2xl ring-1 ring-white/10" onClick={() => setOpen(false)}>
          <Link href="/" className={item}>
            Home
          </Link>
          {loggedIn ? (
            <Link href="/dashboard" className={item}>
              My shirt
            </Link>
          ) : (
            <>
              <Link href="/login?mode=signup" className={item}>
                Create my shirt
              </Link>
              <Link href="/login" className={item}>
                Log in
              </Link>
            </>
          )}
          <Link href="/support" className={`${item} text-brand`}>
            ☕ Support the app
          </Link>
          {loggedIn && (
            <form action={signOut}>
              <button type="submit" className={`${item} w-full text-left text-white/60`}>
                Log out
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
