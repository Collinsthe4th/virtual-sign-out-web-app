import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-4 text-center">
      <Logo />
      <p className="mt-8 text-5xl">👕❓</p>
      <h1 className="mt-4 font-display text-2xl font-bold text-white">We couldn&apos;t find that shirt</h1>
      <p className="mt-2 text-white/60">Check the link with the person who sent it to you.</p>
      <Link href="/" className="btn-primary mt-6">
        Go home
      </Link>
    </main>
  );
}
