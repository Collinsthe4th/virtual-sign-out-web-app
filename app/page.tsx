import Link from "next/link";
import { Footer, Header } from "@/components/Header";
import { ShirtSVG } from "@/components/ShirtSVG";
import type { ShirtInfo, Sig } from "@/lib/shirt";

const DEMO_SHIRT: ShirtInfo = {
  owner_name: "Tolu Adeyemi",
  department: "Computer Science",
  school: "UNILAG",
  class_year: new Date().getFullYear(),
  class_side: "front",
  shirt_color: "#ffffff",
};

const d = (id: string, partial: Omit<Sig, "id" | "side">): Sig => ({ id, side: "front", ...partial });
const DEMO_SIGS: Sig[] = [
  d("1", { kind: "type", text: "Chidinma ❤", font: "dancing", color: "#db2777", paths: null, x: 30, y: 25, w: 28, r: -8 }),
  d("2", { kind: "type", text: "Big Tunde", font: "marker", color: "#1d4ed8", paths: null, x: 36, y: 72, w: 30, r: 6 }),
  d("3", {
    kind: "draw",
    paths: "M90 260Q160 120 230 250Q290 360 350 210Q410 70 480 230Q540 350 610 190Q680 60 760 220Q820 320 910 170",
    text: null,
    font: null,
    color: "#111111",
    x: 66,
    y: 62,
    w: 26,
    r: -12,
  }),
  d("4", { kind: "type", text: "Emeka O.", font: "vibes", color: "#15803d", paths: null, x: 70, y: 82, w: 26, r: -4 }),
  d("5", { kind: "type", text: "Fola 🎉", font: "caveat", color: "#7c3aed", paths: null, x: 24, y: 47, w: 20, r: 10 }),
  d("6", { kind: "type", text: "Mummy", font: "dancing", color: "#dc2626", paths: null, x: 55, y: 92, w: 22, r: 3 }),
];

const STEPS = [
  { n: "1", title: "Create your shirt", body: "Add your name, department, school and graduating class. Pick your shirt colour." },
  { n: "2", title: "Share your link", body: "Open signing and send your link or QR code to friends and family. It stays open for 24 hours." },
  { n: "3", title: "Watch it fill up", body: "Everyone draws or types their signature and picks a spot. You see every name and message." },
];

export default function Home() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4">
        <section className="grid items-center gap-8 py-10 md:grid-cols-2 md:py-16">
          <div className="text-center md:text-left">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand">Sign-out day, online</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] text-white sm:text-5xl">
              Your sign-out shirt, signed by <span className="text-brand">everyone</span>.
            </h1>
            <p className="mt-4 text-lg text-white/65">
              Friends and family who can&apos;t make it in person can still sign your shirt. Share one link and they
              add their name, signature and a little message, with no account needed.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
              <Link href="/login?mode=signup" className="btn-primary text-lg">
                Create my shirt
              </Link>
              <Link href="/login" className="btn-ghost">
                I already have one
              </Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-8 rounded-full bg-brand/30 blur-3xl" />
            <ShirtSVG shirt={DEMO_SHIRT} side="front" signatures={DEMO_SIGS} className="relative h-auto w-full drop-shadow-2xl" />
          </div>
        </section>

        <section className="py-10">
          <h2 className="text-center font-display text-2xl font-bold text-white sm:text-3xl">How it works</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="card">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand font-bold text-black">
                  {s.n}
                </span>
                <p className="mt-4 font-display text-lg font-bold text-white">{s.title}</p>
                <p className="mt-1 text-sm text-white/60">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 py-10 sm:grid-cols-2">
          {[
            ["👕", "Front and back", "Signers drag their signature to any spot, on either side of the shirt."],
            ["✍️", "Draw or type", "Sign with a finger, or type a name in a handwriting font. Eight marker colours."],
            ["⏳", "24-hour link", "Your link closes automatically after 24 hours, just like a real sign-out."],
            ["💸", "Gifts (optional)", "Add your bank details. Signers only see them after they've signed."],
            ["📸", "Save the memory", "Download your finished shirt as an image to post anywhere."],
            ["🔒", "Private messages", "Only you see who signed and what they wrote."],
          ].map(([icon, title, body]) => (
            <div key={title} className="card flex gap-4">
              <span className="text-2xl">{icon}</span>
              <div>
                <p className="font-semibold text-white">{title}</p>
                <p className="mt-1 text-sm text-white/60">{body}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="my-10 rounded-[2rem] bg-brand p-8 text-center text-black">
          <p className="font-display text-3xl font-bold">Ready to sign out? 🎓</p>
          <p className="mt-2 font-medium">It takes a minute to set up. Free for every final-year student.</p>
          <Link href="/login?mode=signup" className="mt-6 inline-flex rounded-full bg-black px-6 py-3 font-bold text-white">
            Create my shirt
          </Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
