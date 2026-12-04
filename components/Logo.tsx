import Link from "next/link";

export function ShirtIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path
        d="M11 4 Q16 8 21 4 L28 8 L30.5 14 L25.5 15.5 L25.5 28 L6.5 28 L6.5 15.5 L1.5 14 L4 8 Z"
        fill="#ff6b00"
      />
      <path d="M9 19 Q12 15 14 19 T19 19 T23 17" fill="none" stroke="#0a0a0a" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-white">
      <ShirtIcon />
      <span>
        <span className="text-brand">Sign</span> My Shirt
      </span>
    </Link>
  );
}
