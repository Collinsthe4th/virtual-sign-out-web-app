import type { Metadata } from "next";
import { Footer, Header } from "@/components/Header";
import { CopyButton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Support the app",
  description: "Sign My Shirt is free for every final-year student. Help keep it running.",
};

export default function SupportPage() {
  const bmc = process.env.NEXT_PUBLIC_SUPPORT_BMC_URL;
  const bankName = process.env.NEXT_PUBLIC_SUPPORT_BANK_NAME;
  const accountNumber = process.env.NEXT_PUBLIC_SUPPORT_ACCOUNT_NUMBER;
  const accountName = process.env.NEXT_PUBLIC_SUPPORT_ACCOUNT_NAME;
  const hasBank = !!(bankName && accountNumber && accountName);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-xl px-4 py-10">
        <div className="text-center">
          <p className="text-5xl">☕</p>
          <h1 className="mt-3 font-display text-3xl font-bold text-white">Support Sign My Shirt</h1>
          <p className="mt-3 text-white/65">
            Sign My Shirt is free for every final-year student. If it made your sign-out special, you can buy the maker a
            coffee to help cover hosting and keep it free.
          </p>
        </div>

        <div className="mt-8 space-y-4">
          {bmc && (
            <a href={bmc} target="_blank" rel="noreferrer" className="btn-primary w-full text-lg">
              ☕ Buy me a coffee
            </a>
          )}
          {hasBank && (
            <div className="card">
              <p className="text-sm font-semibold text-brand">Send by bank transfer</p>
              <div className="mt-3 rounded-2xl bg-black/40 p-4">
                <p className="text-xs uppercase tracking-wider text-white/50">{bankName}</p>
                <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-white">{accountNumber}</p>
                <p className="mt-1 text-sm text-white/80">{accountName}</p>
              </div>
              <CopyButton text={accountNumber!} label="Copy account number" className="mt-4 w-full" />
            </div>
          )}
          {!bmc && !hasBank && (
            <div className="card text-center text-sm text-white/60">
              Support options are coming soon. Thanks for thinking of us! 🧡
            </div>
          )}
          <p className="text-center text-sm text-white/50">Sharing the app with your coursemates helps too!</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
