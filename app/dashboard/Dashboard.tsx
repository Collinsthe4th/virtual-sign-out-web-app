"use client";

import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useMemo, useState, useTransition } from "react";
import { openSigning, saveBank, updateShirt } from "./actions";
import { SigGlyph } from "@/components/ShirtSVG";
import { DownloadButtons } from "@/components/SignFlow";
import { ShirtViewer } from "@/components/ShirtViewer";
import { CopyButton, Remaining, Spinner, useNow } from "@/components/ui";
import {
  BOX_H,
  BOX_W,
  SHIRT_COLORS,
  possessive,
  signingState,
  type Bank,
  type OwnerShirt,
  type OwnerSig,
  type Side,
} from "@/lib/shirt";

type Tab = "shirt" | "signers" | "share" | "settings";

const NIGERIAN_BANKS = [
  "Access Bank", "Citibank", "Ecobank", "Fidelity Bank", "First Bank", "FCMB", "Globus Bank", "GTBank",
  "Heritage Bank", "Jaiz Bank", "Keystone Bank", "Kuda", "Moniepoint", "Opay", "Palmpay", "Polaris Bank",
  "Providus Bank", "Stanbic IBTC", "Standard Chartered", "Sterling Bank", "SunTrust Bank", "Titan Trust Bank",
  "Union Bank", "UBA", "Unity Bank", "Wema Bank", "Zenith Bank",
];

export function Dashboard({
  shirt,
  signatures,
  bank,
  shareUrl,
  email,
  serverNow,
}: {
  shirt: OwnerShirt;
  signatures: OwnerSig[];
  bank: Bank | null;
  shareUrl: string;
  email: string;
  serverNow: number;
}) {
  const router = useRouter();
  const now = useNow(serverNow);
  const state = signingState(shirt, now);
  const [tab, setTab] = useState<Tab>(!shirt.owner_name ? "settings" : state === "not_open" ? "share" : "shirt");

  // Keep the shirt fresh while signing is open.
  useEffect(() => {
    if (state !== "open") return;
    const t = setInterval(() => router.refresh(), 30_000);
    return () => clearInterval(t);
  }, [state, router]);

  const tabs: [Tab, string][] = [
    ["shirt", "Shirt"],
    ["signers", `Signers (${signatures.length})`],
    ["share", "Share"],
    ["settings", "Settings"],
  ];

  return (
    <div>
      <div className="mb-5">
        <p className="text-sm text-white/50">{email}</p>
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
          {shirt.owner_name ? `${possessive(shirt.owner_name)} shirt` : "Set up your shirt"}
        </h1>
        <div className="mt-2">
          {state === "open" && shirt.signing_closes_at && (
            <span className="rounded-full bg-green-500/15 px-3 py-1 text-xs font-semibold text-green-300 ring-1 ring-green-500/30">
              ● Signing open · closes in <Remaining closesAt={shirt.signing_closes_at} now={now} />
            </span>
          )}
          {state === "closed" && (
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">
              Signing closed · {signatures.length} signatures
            </span>
          )}
          {state === "not_open" && (
            <span className="rounded-full bg-brand/15 px-3 py-1 text-xs font-semibold text-brand ring-1 ring-brand/30">
              Not open yet
            </span>
          )}
        </div>
      </div>

      <nav className="sticky top-14 z-30 -mx-4 mb-5 flex gap-1 overflow-x-auto bg-ink/90 px-4 py-2 backdrop-blur">
        {tabs.map(([t, label]) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === t ? "bg-brand text-black" : "text-white/70 ring-1 ring-white/10 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "shirt" && <ShirtTab shirt={shirt} signatures={signatures} />}
      {tab === "signers" && <SignersTab shirt={shirt} signatures={signatures} />}
      {tab === "share" && <ShareTab shirt={shirt} shareUrl={shareUrl} now={now} />}
      {tab === "settings" && <SettingsTab shirt={shirt} signatures={signatures} bank={bank} />}
    </div>
  );
}

function ShirtTab({ shirt, signatures }: { shirt: OwnerShirt; signatures: OwnerSig[] }) {
  return (
    <div>
      <ShirtViewer shirt={shirt} signatures={signatures} />
      <DownloadButtons
        shirt={shirt}
        sigs={signatures}
        title={`${possessive(shirt.owner_name || "My")} Sign-Out Shirt`}
      />
      {signatures.length === 0 && (
        <p className="mt-4 text-center text-sm text-white/50">No signatures yet. Share your link to get started!</p>
      )}
    </div>
  );
}

function SignersTab({ shirt, signatures }: { shirt: OwnerShirt; signatures: OwnerSig[] }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s
      ? signatures.filter((g) => g.signer_name.toLowerCase().includes(s) || (g.message ?? "").toLowerCase().includes(s))
      : signatures;
  }, [q, signatures]);

  if (signatures.length === 0) {
    return (
      <div className="card text-center text-sm text-white/60">
        Nobody has signed yet. When they do, you&apos;ll see their names, signatures and messages here.
      </div>
    );
  }

  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search names or messages" className="input mb-4" />
      <ul className="space-y-3">
        {list.map((g) => (
          <li key={g.id} className="card flex gap-4">
            <div
              className="h-16 w-28 shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10"
              style={{ background: shirt.shirt_color }}
            >
              <svg viewBox={`0 0 ${BOX_W} ${BOX_H}`} className="h-full w-full">
                <SigGlyph sig={g} />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <p className="truncate font-semibold text-white">{g.signer_name}</p>
                <p className="text-xs text-white/40">
                  {new Date(g.created_at).toLocaleString(undefined, {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                  })}{" "}
                  · {g.side}
                </p>
              </div>
              {g.message ? (
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-white/75">“{g.message}”</p>
              ) : (
                <p className="mt-1 text-sm italic text-white/30">No message</p>
              )}
            </div>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="mt-4 text-center text-sm text-white/50">No matches.</p>}
    </div>
  );
}

function ShareTab({ shirt, shareUrl, now }: { shirt: OwnerShirt; shareUrl: string; now: number }) {
  const router = useRouter();
  const state = signingState(shirt, now);
  const [qr, setQr] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    QRCode.toDataURL(shareUrl, { width: 640, margin: 2, color: { dark: "#0a0a0a", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(null));
  }, [shareUrl]);

  const shareText = `It's my sign-out! 🎓 Sign my virtual shirt before the link closes: ${shareUrl}`;

  return (
    <div className="space-y-5">
      {state === "not_open" && (
        <div className="card">
          <p className="font-display text-lg font-bold text-white">Open your shirt for signing</p>
          <p className="mt-1 text-sm text-white/65">
            Once you open it, your link stays active for exactly <strong className="text-white">24 hours</strong>. After
            that nobody can sign. You can only do this once, so share your link right after opening.
          </p>
          {!shirt.owner_name && (
            <p className="mt-3 text-sm text-brand">Add your name in Settings first.</p>
          )}
          {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
          {!confirming ? (
            <button
              type="button"
              className="btn-primary mt-4 w-full"
              disabled={!shirt.owner_name}
              onClick={() => setConfirming(true)}
            >
              Open signing for 24 hours
            </button>
          ) : (
            <div className="mt-4 flex gap-2">
              <button type="button" className="btn-ghost" onClick={() => setConfirming(false)} disabled={pending}>
                Not yet
              </button>
              <button
                type="button"
                className="btn-primary flex-1"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await openSigning();
                    if (!r.ok) setError(r.error);
                    setConfirming(false);
                    router.refresh();
                  })
                }
              >
                {pending ? <Spinner /> : null} Yes, start the 24 hours
              </button>
            </div>
          )}
        </div>
      )}

      {state === "open" && shirt.signing_closes_at && (
        <div className="card ring-green-500/30">
          <p className="font-semibold text-green-300">
            Your link is live. It closes in <Remaining closesAt={shirt.signing_closes_at} now={now} />.
          </p>
          <p className="mt-1 text-sm text-white/60">
            Closes {new Date(shirt.signing_closes_at).toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" })}
          </p>
        </div>
      )}
      {state === "closed" && (
        <div className="card">
          <p className="font-semibold text-white">Your 24-hour signing window has ended.</p>
          <p className="mt-1 text-sm text-white/60">Your link still shows the finished shirt to anyone who opens it.</p>
        </div>
      )}

      <div className="card">
        <p className="text-sm font-semibold text-white">Your signing link</p>
        <div className="mt-2 flex items-center gap-2 rounded-2xl bg-black/40 p-2 pl-4 ring-1 ring-white/10">
          <p className="min-w-0 flex-1 truncate font-mono text-sm text-white/85">{shareUrl}</p>
          <CopyButton text={shareUrl} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            className="btn-ghost text-sm"
          >
            Share on WhatsApp
          </a>
          <button
            type="button"
            className="btn-ghost text-sm"
            onClick={async () => {
              if (navigator.share) {
                try {
                  await navigator.share({ title: "Sign my shirt", text: shareText, url: shareUrl });
                } catch {}
              } else {
                window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`, "_blank");
              }
            }}
          >
            More options
          </button>
        </div>
      </div>

      <div className="card text-center">
        <p className="text-sm font-semibold text-white">QR code</p>
        <p className="mt-1 text-xs text-white/50">Print it or put it on a slide so people can scan and sign.</p>
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt="QR code for your signing link" className="mx-auto mt-4 w-56 rounded-2xl" />
        ) : (
          <div className="mx-auto mt-4 h-56 w-56 animate-pulse rounded-2xl bg-white/10" />
        )}
        {qr && (
          <a href={qr} download="sign-my-shirt-qr.png" className="btn-secondary mt-4 inline-flex text-sm">
            Download QR code
          </a>
        )}
      </div>
    </div>
  );
}

function SettingsTab({ shirt, signatures, bank }: { shirt: OwnerShirt; signatures: OwnerSig[]; bank: Bank | null }) {
  const router = useRouter();
  const year = new Date().getFullYear();
  const [draft, setDraft] = useState({
    owner_name: shirt.owner_name,
    department: shirt.department,
    school: shirt.school,
    class_year: shirt.class_year ?? year,
    class_side: shirt.class_side,
    shirt_color: shirt.shirt_color,
    notify_email: shirt.notify_email,
  });
  const [side, setSide] = useState<Side>("front");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const [bankDraft, setBankDraft] = useState<Bank>(bank ?? { bank_name: "", account_number: "", account_name: "" });
  const [bankMsg, setBankMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [bankPending, startBank] = useTransition();

  const set = <K extends keyof typeof draft>(k: K, v: (typeof draft)[K]) => setDraft((d) => ({ ...d, [k]: v }));

  return (
    <div className="space-y-6">
      <ShirtViewer
        shirt={{ ...shirt, ...draft }}
        signatures={signatures}
        side={side}
        onSideChange={setSide}
        showZoom={false}
      />

      <form
        className="card space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setMsg(null);
          start(async () => {
            const r = await updateShirt(draft);
            setMsg(r.ok ? { ok: true, text: "Saved ✓" } : { ok: false, text: r.error });
            if (r.ok) router.refresh();
          });
        }}
      >
        <p className="font-display text-lg font-bold text-white">Your shirt</p>
        <label className="block">
          <span className="text-sm font-semibold text-white">Your name (on the pocket)</span>
          <input
            required
            maxLength={60}
            className="input mt-1"
            value={draft.owner_name}
            onChange={(e) => set("owner_name", e.target.value)}
            placeholder="e.g. Collins Akagha"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-white">Department</span>
            <input
              maxLength={80}
              className="input mt-1"
              value={draft.department}
              onChange={(e) => set("department", e.target.value)}
              placeholder="e.g. Computer Science"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-white">School</span>
            <input
              maxLength={80}
              className="input mt-1"
              value={draft.school}
              onChange={(e) => set("school", e.target.value)}
              placeholder="e.g. UNILAG"
            />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-white">Graduating class</span>
            <select
              className="input mt-1"
              value={draft.class_year}
              onChange={(e) => set("class_year", Number(e.target.value))}
            >
              {Array.from({ length: 13 }, (_, i) => year - 6 + i).map((y) => (
                <option key={y} value={y}>
                  Class of &apos;{String(y).slice(-2)} ({y})
                </option>
              ))}
            </select>
          </label>
          <div>
            <span className="text-sm font-semibold text-white">&ldquo;Class of&rdquo; goes on the</span>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {(["front", "back"] as Side[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    set("class_side", s);
                    setSide(s);
                  }}
                  className={`rounded-2xl py-3 text-sm font-semibold capitalize ring-1 transition ${
                    draft.class_side === s ? "bg-brand text-black ring-brand" : "text-white/70 ring-white/15"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div>
          <span className="text-sm font-semibold text-white">Shirt colour</span>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {SHIRT_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                title={c.name}
                aria-label={c.name}
                onClick={() => set("shirt_color", c.hex)}
                className={`h-10 w-10 rounded-full ring-2 transition ${
                  draft.shirt_color.toLowerCase() === c.hex ? "scale-110 ring-brand" : "ring-white/20"
                }`}
                style={{ background: c.hex }}
              />
            ))}
            <label className="relative flex h-10 items-center gap-2 rounded-full px-3 text-sm text-white/70 ring-1 ring-white/20">
              Custom
              <input
                type="color"
                value={draft.shirt_color}
                onChange={(e) => set("shirt_color", e.target.value)}
                className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
              />
            </label>
          </div>
        </div>
        <label className="flex items-center justify-between gap-4 rounded-2xl bg-black/30 p-4 ring-1 ring-white/10">
          <span>
            <span className="block text-sm font-semibold text-white">Email me when someone signs</span>
            <span className="block text-xs text-white/50">Sent to your account email</span>
          </span>
          <input
            type="checkbox"
            checked={draft.notify_email}
            onChange={(e) => set("notify_email", e.target.checked)}
            className="h-5 w-5 accent-[#ff6b00]"
          />
        </label>
        {msg && <p className={`text-sm ${msg.ok ? "text-green-300" : "text-red-300"}`}>{msg.text}</p>}
        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending ? <Spinner /> : null} Save shirt
        </button>
      </form>

      <form
        className="card space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setBankMsg(null);
          startBank(async () => {
            const r = await saveBank(bankDraft);
            setBankMsg(r.ok ? { ok: true, text: "Bank details saved ✓" } : { ok: false, text: r.error });
            if (r.ok) router.refresh();
          });
        }}
      >
        <div>
          <p className="font-display text-lg font-bold text-white">Receive gifts (optional)</p>
          <p className="mt-1 text-sm text-white/60">
            Signers see these details only <strong className="text-white">after</strong> they sign, with a button to copy
            your account number.
          </p>
        </div>
        <label className="block">
          <span className="text-sm font-semibold text-white">Bank</span>
          <input
            list="ng-banks"
            maxLength={60}
            className="input mt-1"
            value={bankDraft.bank_name}
            onChange={(e) => setBankDraft((b) => ({ ...b, bank_name: e.target.value }))}
            placeholder="e.g. GTBank"
          />
          <datalist id="ng-banks">
            {NIGERIAN_BANKS.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-white">Account number</span>
            <input
              inputMode="numeric"
              maxLength={10}
              className="input mt-1 font-mono tracking-widest"
              value={bankDraft.account_number}
              onChange={(e) => setBankDraft((b) => ({ ...b, account_number: e.target.value.replace(/\D/g, "") }))}
              placeholder="0123456789"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-white">Account name</span>
            <input
              maxLength={80}
              className="input mt-1"
              value={bankDraft.account_name}
              onChange={(e) => setBankDraft((b) => ({ ...b, account_name: e.target.value }))}
              placeholder="As shown by your bank"
            />
          </label>
        </div>
        {bankMsg && <p className={`text-sm ${bankMsg.ok ? "text-green-300" : "text-red-300"}`}>{bankMsg.text}</p>}
        <div className="flex gap-2">
          {bank && (
            <button
              type="button"
              className="btn-ghost"
              disabled={bankPending}
              onClick={() =>
                startBank(async () => {
                  const r = await saveBank(null);
                  if (r.ok) {
                    setBankDraft({ bank_name: "", account_number: "", account_name: "" });
                    setBankMsg({ ok: true, text: "Bank details removed" });
                    router.refresh();
                  } else setBankMsg({ ok: false, text: r.error });
                })
              }
            >
              Remove
            </button>
          )}
          <button type="submit" className="btn-primary flex-1" disabled={bankPending}>
            {bankPending ? <Spinner /> : null} Save bank details
          </button>
        </div>
      </form>
    </div>
  );
}
