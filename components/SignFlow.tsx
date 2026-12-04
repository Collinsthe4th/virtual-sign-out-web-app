"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ShirtViewer, SideToggle } from "./ShirtViewer";
import { SigGlyph } from "./ShirtSVG";
import { SignaturePad } from "./SignaturePad";
import { BankCard, Remaining, Spinner, useNow } from "./ui";
import { SIG_FAMILY } from "@/lib/fontFamilies";
import { downloadOrShare, renderShirtImage } from "@/lib/exportShirt";
import {
  BOX_H,
  BOX_W,
  FONT_KEYS,
  FONT_META,
  INK_COLORS,
  SHIRT_H,
  SHIRT_W,
  classLabel,
  firstName,
  isDark,
  keepOnShirt,
  possessive,
  sigTransform,
  signingState,
  type Bank,
  type FontKey,
  type PublicShirt,
  type ShirtInfo,
  type Side,
  type Sig,
} from "@/lib/shirt";

type Step = "details" | "signature" | "place" | "done";
type Pos = { x: number; y: number; w: number; r: number };

const ERRORS: Record<string, string> = {
  not_open: "This shirt isn't open for signing yet.",
  closed: "Signing for this shirt has closed.",
  already_signed: "You've already signed this shirt from this device.",
  rate_limited: "Too many signatures from your network right now. Please try again in a few minutes.",
  invalid: "Something about your signature wasn't valid. Please check and try again.",
  not_found: "This shirt doesn't exist.",
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function SignFlow({
  shirt,
  initialSigned,
  initialBank,
  serverNow,
}: {
  shirt: PublicShirt;
  initialSigned: boolean;
  initialBank: Bank | null;
  serverNow: number;
}) {
  const now = useNow(serverNow);
  const state = signingState(shirt, now);
  const owner = shirt.owner_name || "your friend";
  const first = firstName(owner);

  const [sigs, setSigs] = useState<Sig[]>(shirt.signatures);
  const [step, setStep] = useState<Step>(initialSigned ? "done" : "details");
  const [justSigned, setJustSigned] = useState(false);
  const [bank, setBank] = useState<Bank | null>(initialBank);

  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [paths, setPaths] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [font, setFont] = useState<FontKey>("caveat");
  const [color, setColor] = useState(isDark(shirt.shirt_color) ? "#ffffff" : "#111111");

  const [side, setSide] = useState<Side>("front");
  const [pos, setPos] = useState<Pos>({ x: 30, y: 55, w: 30, r: 0 });
  const posRef = useRef(pos);
  posRef.current = pos;
  const svgRef = useRef<SVGSVGElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mySig = {
    kind: mode,
    paths: mode === "draw" ? paths : null,
    text: mode === "type" ? typed.trim() : null,
    font: mode === "type" ? font : null,
    color,
  } as const;
  const sigReady = mode === "draw" ? !!paths : typed.trim().length > 0;

  const header = (
    <div className="mb-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand">
        {classLabel(shirt.class_year) || "Sign-out day"}
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">{possessive(owner)} sign-out shirt</h1>
      {(shirt.department || shirt.school) && (
        <p className="mt-1 text-sm text-white/60">{[shirt.department, shirt.school].filter(Boolean).join(" · ")}</p>
      )}
      <div className="mt-3 flex justify-center">
        {state === "open" && shirt.signing_closes_at && (
          <span className="rounded-full bg-green-500/15 px-3 py-1 text-xs font-semibold text-green-300 ring-1 ring-green-500/30">
            ● Open · closes in <Remaining closesAt={shirt.signing_closes_at} now={now} />
          </span>
        )}
        {state === "closed" && (
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">Signing closed</span>
        )}
        {state === "not_open" && (
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">Not open yet</span>
        )}
      </div>
    </div>
  );

  // ---------------- done ----------------
  if (step === "done") {
    return (
      <div>
        {header}
        <div className="mb-5 rounded-3xl bg-white/5 p-5 text-center ring-1 ring-white/10">
          <p className="text-2xl">🎉</p>
          <p className="mt-1 font-display text-xl font-bold text-white">
            {justSigned ? `Thanks, ${firstName(name)}!` : "You've signed this shirt"}
          </p>
          <p className="mt-1 text-sm text-white/60">
            Your signature is on {possessive(owner)} shirt. Only {first} can see your name and message.
          </p>
        </div>
        <ShirtViewer shirt={shirt} signatures={sigs} toolbarExtra={null} />
        <DownloadButtons shirt={shirt} sigs={sigs} title={`${possessive(owner)} Sign-Out Shirt`} />
        {bank && (
          <div className="mt-6">
            <BankCard bank={bank} ownerName={first} />
          </div>
        )}
        <CreateYourOwn />
      </div>
    );
  }

  // ---------------- not open / closed ----------------
  if (state !== "open") {
    return (
      <div>
        {header}
        <div className="mb-5 rounded-3xl bg-white/5 p-5 text-center text-sm text-white/70 ring-1 ring-white/10">
          {state === "not_open"
            ? `${first} hasn't opened their shirt for signing yet. Check back soon!`
            : `The 24-hour signing window for ${possessive(first)} shirt has ended. Here's how it turned out.`}
        </div>
        <ShirtViewer shirt={shirt} signatures={sigs} />
        {state === "closed" && (
          <DownloadButtons shirt={shirt} sigs={sigs} title={`${possessive(owner)} Sign-Out Shirt`} />
        )}
        <CreateYourOwn />
      </div>
    );
  }

  // ---------------- signing steps ----------------
  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: shirt.slug,
          name: name.trim(),
          message: message.trim() || null,
          kind: mode,
          paths: mySig.paths,
          text: mySig.text,
          font: mySig.font,
          color,
          side,
          x: +pos.x.toFixed(2),
          y: +pos.y.toFixed(2),
          w: +pos.w.toFixed(2),
          r: +pos.r.toFixed(1),
          website,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; bank?: Bank | null; id?: string };
      if (!res.ok || !data.ok) {
        if (data.error === "already_signed") {
          setStep("done");
          return;
        }
        setError(ERRORS[data.error ?? ""] ?? "Something went wrong. Please try again.");
        return;
      }
      setSigs((s) => [
        ...s,
        { id: data.id ?? "mine", kind: mode, paths: mySig.paths, text: mySig.text, font: mySig.font, color, side, ...pos },
      ]);
      setBank(data.bank ?? null);
      setJustSigned(true);
      setStep("done");
      try {
        localStorage.setItem(`signed:${shirt.slug}`, "1");
      } catch {}
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const toSvg = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const p = pt.matrixTransform(m.inverse());
    return { x: (p.x / SHIRT_W) * 100, y: (p.y / SHIRT_H) * 100 };
  };

  const onShirtPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    const p = toSvg(e.clientX, e.clientY);
    if (!p) return;
    e.preventDefault();
    const onMine = (e.target as Element).closest("[data-mine]");
    const dx = onMine ? posRef.current.x - p.x : 0;
    const dy = onMine ? posRef.current.y - p.y : 0;
    setPos((s) => ({ ...s, ...keepOnShirt(clamp(p.x + dx, 0, 100), clamp(p.y + dy, 0, 100)) }));
    const move = (ev: PointerEvent) => {
      const q = toSvg(ev.clientX, ev.clientY);
      if (q) setPos((s) => ({ ...s, ...keepOnShirt(clamp(q.x + dx, 0, 100), clamp(q.y + dy, 0, 100)) }));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  return (
    <div>
      {header}
      <Steps step={step} />

      {step === "details" && (
        <form
          className="space-y-4 rounded-3xl bg-white/5 p-5 ring-1 ring-white/10"
          onSubmit={(e) => {
            e.preventDefault();
            if (!typed) setTyped(name.trim().slice(0, 40));
            setStep("signature");
          }}
        >
          <label className="block">
            <span className="text-sm font-semibold text-white">Your name</span>
            <input
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ada Okafor"
              className="input mt-1"
              autoComplete="name"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-white">
              Leave a message <span className="font-normal text-white/50">(optional)</span>
            </span>
            <textarea
              maxLength={280}
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Congrats ${first}! See you at the top 🚀`}
              className="input mt-1 resize-none"
            />
            <span className="mt-1 block text-xs text-white/50">
              Only {first} sees your name and message. They won&apos;t appear on the shirt.
            </span>
          </label>
          <input
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className="hidden"
            aria-hidden
            name="website"
          />
          <button type="submit" disabled={!name.trim()} className="btn-primary w-full">
            Next: your signature →
          </button>
        </form>
      )}

      {step === "signature" && (
        <div className="space-y-4 rounded-3xl bg-white/5 p-5 ring-1 ring-white/10">
          <div className="inline-flex rounded-full bg-white/5 p-1 ring-1 ring-white/10">
            {(["draw", "type"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  mode === m ? "bg-brand text-black" : "text-white/70"
                }`}
              >
                {m === "draw" ? "✍️ Draw" : "Aa Type"}
              </button>
            ))}
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-white">Marker colour</p>
            <div className="flex flex-wrap gap-2">
              {INK_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  aria-label={c.name}
                  onClick={() => setColor(c.hex)}
                  className={`h-9 w-9 rounded-full ring-2 transition ${color === c.hex ? "scale-110 ring-brand" : "ring-white/20"}`}
                  style={{ background: c.hex }}
                />
              ))}
            </div>
          </div>

          {mode === "draw" ? (
            <SignaturePad color={color} background={shirt.shirt_color} onChange={setPaths} />
          ) : (
            <div className="space-y-3">
              <input
                maxLength={40}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder="Type your signature"
                className="input"
              />
              <div className="grid grid-cols-2 gap-2">
                {FONT_KEYS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFont(f)}
                    className={`overflow-hidden rounded-2xl px-3 py-3 text-left ring-2 transition ${
                      font === f ? "ring-brand" : "ring-white/10"
                    }`}
                    style={{ background: shirt.shirt_color }}
                  >
                    <span
                      className="block truncate text-2xl"
                      style={{ fontFamily: SIG_FAMILY[f], fontWeight: FONT_META[f].weight, color }}
                    >
                      {typed.trim() || "Your name"}
                    </span>
                    <span className="mt-1 block text-[11px] font-semibold uppercase tracking-wider" style={{ color: isDark(shirt.shirt_color) ? "#fff9" : "#0009" }}>
                      {FONT_META[f].label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={() => setStep("details")}>
              ← Back
            </button>
            <button type="button" disabled={!sigReady} className="btn-primary flex-1" onClick={() => setStep("place")}>
              Next: place it on the shirt →
            </button>
          </div>
        </div>
      )}

      {step === "place" && (
        <div className="space-y-4">
          <p className="text-center text-sm text-white/70">
            Drag your signature (or tap anywhere) to choose your spot. Switch to the back if you like.
          </p>
          <ShirtViewer
            shirt={shirt}
            signatures={sigs}
            side={side}
            onSideChange={setSide}
            svgRef={svgRef}
            onPointerDown={onShirtPointerDown}
            interactive
            showZoom={false}
            overlay={
              <g transform={sigTransform(pos)} data-mine="1" style={{ cursor: "grab" }}>
                <rect
                  x={-24}
                  y={-24}
                  width={BOX_W + 48}
                  height={BOX_H + 48}
                  rx={40}
                  fill="rgba(255,107,0,0.10)"
                  stroke="#ff6b00"
                  strokeWidth={10}
                  strokeDasharray="36 24"
                />
                <SigGlyph sig={mySig} />
              </g>
            }
          />
          <div className="grid gap-4 rounded-3xl bg-white/5 p-5 ring-1 ring-white/10 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-white">Size</span>
              <input
                type="range"
                min={14}
                max={45}
                step={0.5}
                value={pos.w}
                onChange={(e) => setPos((s) => ({ ...s, w: +e.target.value }))}
                className="mt-2 w-full accent-[#ff6b00]"
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-white">Tilt</span>
              <input
                type="range"
                min={-30}
                max={30}
                step={1}
                value={pos.r}
                onChange={(e) => setPos((s) => ({ ...s, r: +e.target.value }))}
                className="mt-2 w-full accent-[#ff6b00]"
              />
            </label>
          </div>
          {error && <p className="rounded-2xl bg-red-500/10 p-3 text-sm text-red-300 ring-1 ring-red-500/30">{error}</p>}
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={() => setStep("signature")} disabled={submitting}>
              ← Back
            </button>
            <button type="button" className="btn-primary flex-1" onClick={submit} disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner /> Signing…
                </>
              ) : (
                "Sign the shirt ✍️"
              )}
            </button>
          </div>
          <p className="text-center text-xs text-white/40">You can only sign once, so make it count.</p>
        </div>
      )}
    </div>
  );
}

function Steps({ step }: { step: Step }) {
  const items: [Step, string][] = [
    ["details", "Details"],
    ["signature", "Signature"],
    ["place", "Place it"],
  ];
  const idx = items.findIndex(([s]) => s === step);
  return (
    <ol className="mb-5 flex items-center justify-center gap-2 text-xs font-semibold">
      {items.map(([s, label], i) => (
        <li key={s} className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full ${
              i <= idx ? "bg-brand text-black" : "bg-white/10 text-white/50"
            }`}
          >
            {i + 1}
          </span>
          <span className={i <= idx ? "text-white" : "text-white/40"}>{label}</span>
          {i < items.length - 1 && <span className="mx-1 h-px w-5 bg-white/20" />}
        </li>
      ))}
    </ol>
  );
}

export function DownloadButtons({ shirt, sigs, title }: { shirt: ShirtInfo; sigs: Sig[]; title: string }) {
  const [busy, setBusy] = useState(false);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    try {
      const f = new File([new Blob()], "x.png", { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      setCanShare(!!nav.canShare && nav.canShare({ files: [f] }));
    } catch {
      setCanShare(false);
    }
  }, []);
  const run = async (share: boolean) => {
    setBusy(true);
    try {
      const blob = await renderShirtImage(shirt, sigs, title);
      await downloadOrShare(blob, "sign-out-shirt.png", share);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-4 flex gap-2">
      <button type="button" className="btn-secondary flex-1" disabled={busy} onClick={() => run(false)}>
        {busy ? <Spinner /> : "⬇"} Download image
      </button>
      {canShare && (
        <button type="button" className="btn-ghost" disabled={busy} onClick={() => run(true)}>
          Share
        </button>
      )}
    </div>
  );
}

function CreateYourOwn() {
  return (
    <div className="mt-10 rounded-3xl bg-white/5 p-5 text-center ring-1 ring-white/10">
      <p className="font-display text-lg font-bold text-white">Signing out too? 🎓</p>
      <p className="mt-1 text-sm text-white/60">Create your own virtual shirt and share it with your friends.</p>
      <Link href="/login?mode=signup" className="btn-primary mt-4 inline-flex">
        Create my shirt
      </Link>
    </div>
  );
}
