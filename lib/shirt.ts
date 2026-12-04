// Shared types, geometry and helpers for drawing the shirt.
// Pure functions only, safe to import on the server and in the browser.

export type Side = "front" | "back";
export type FontKey = "caveat" | "dancing" | "vibes" | "marker";
export type SigKind = "draw" | "type";

export interface Sig {
  id: string;
  kind: SigKind;
  paths: string | null;
  text: string | null;
  font: FontKey | null;
  color: string;
  side: Side;
  x: number; // centre, % of shirt width
  y: number; // centre, % of shirt height
  w: number; // width, % of shirt width
  r: number; // rotation, degrees
}

export interface ShirtInfo {
  owner_name: string;
  department: string;
  school: string;
  class_year: number | null;
  class_side: Side;
  shirt_color: string;
}

export interface PublicShirt extends ShirtInfo {
  id: string;
  slug: string;
  signing_opens_at: string | null;
  signing_closes_at: string | null;
  has_bank: boolean;
  signatures: Sig[];
}

export interface OwnerShirt extends ShirtInfo {
  id: string;
  slug: string;
  notify_email: boolean;
  signing_opens_at: string | null;
  signing_closes_at: string | null;
}

export interface Bank {
  bank_name: string;
  account_number: string;
  account_name: string;
}

export interface OwnerSig extends Sig {
  signer_name: string;
  message: string | null;
  created_at: string;
}

export interface SignatureRow {
  id: string;
  signer_name: string;
  message: string | null;
  kind: SigKind;
  paths: string | null;
  sig_text: string | null;
  font: FontKey | null;
  ink_color: string;
  side: Side;
  x: number;
  y: number;
  width: number;
  rotation: number;
  created_at: string;
}

export function rowToOwnerSig(r: SignatureRow): OwnerSig {
  return {
    id: r.id,
    kind: r.kind,
    paths: r.paths,
    text: r.sig_text,
    font: r.font,
    color: r.ink_color,
    side: r.side,
    x: Number(r.x),
    y: Number(r.y),
    w: Number(r.width),
    r: Number(r.rotation),
    signer_name: r.signer_name,
    message: r.message,
    created_at: r.created_at,
  };
}

// ---------- geometry ----------
export const SHIRT_W = 600;
export const SHIRT_H = 640;
export const BOX_W = 1000; // signature box
export const BOX_H = 400;
export const SIG_STROKE = 16;

const BODY =
  "L440 45 L585 142 L532 246 L456 210 Q452 420 460 612 Q300 626 140 612 Q148 420 144 210 L68 246 L15 142 L160 45 Z";
export const SHIRT_PATH: Record<Side, string> = {
  front: `M228 30 Q300 98 372 30 ${BODY}`,
  back: `M228 30 Q300 54 372 30 ${BODY}`,
};

export const POCKET = { x: 355, y: 120, w: 74, h: 82 };

export const INK_COLORS = [
  { name: "Black", hex: "#111111" },
  { name: "Blue", hex: "#1d4ed8" },
  { name: "Red", hex: "#dc2626" },
  { name: "Green", hex: "#15803d" },
  { name: "Purple", hex: "#7c3aed" },
  { name: "Orange", hex: "#ff6b00" },
  { name: "Pink", hex: "#db2777" },
  { name: "White", hex: "#ffffff" },
];

export const SHIRT_COLORS = [
  { name: "White", hex: "#ffffff" },
  { name: "Cream", hex: "#f5ecd7" },
  { name: "Black", hex: "#141414" },
  { name: "Orange", hex: "#ff6b00" },
  { name: "Navy", hex: "#1e3a8a" },
  { name: "Wine", hex: "#7f1d1d" },
  { name: "Green", hex: "#14532d" },
  { name: "Sky", hex: "#7dd3fc" },
  { name: "Grey", hex: "#9ca3af" },
];

export const FONT_META: Record<FontKey, { label: string; size: number; weight: number; k: number }> = {
  caveat: { label: "Casual", size: 230, weight: 600, k: 0.42 },
  dancing: { label: "Elegant", size: 200, weight: 600, k: 0.5 },
  vibes: { label: "Script", size: 210, weight: 400, k: 0.45 },
  marker: { label: "Marker", size: 150, weight: 400, k: 0.62 },
};
export const FONT_KEYS = Object.keys(FONT_META) as FontKey[];

// ---------- colour helpers ----------
export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isDark(hex: string): boolean {
  return luminance(hex) < 0.18;
}

export function textOn(hex: string): string {
  return isDark(hex) ? "#ffffff" : "#111111";
}

/** Colour for the big "CLASS OF" text: brand orange unless the shirt is orange-ish. */
export function classInk(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const [br, bg, bb] = hexToRgb("#ff6b00");
  const dist = Math.sqrt((r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2);
  return dist < 140 ? textOn(hex) : "#ff6b00";
}

/** Mix towards black (light shirts) or white (dark shirts). */
export function tone(hex: string, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  const target = isDark(hex) ? 255 : 0;
  const mix = (v: number) => Math.round(v + (target - v) * amt);
  return `#${[mix(r), mix(g), mix(b)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

// ---------- text helpers ----------
export function classLabel(year: number | null): string {
  return year ? `CLASS OF '${String(year).slice(-2)}` : "";
}

export function firstName(name: string): string {
  const n = name.trim().split(/\s+/)[0];
  return n || "your friend";
}

export function possessive(name: string): string {
  const n = firstName(name);
  return n.endsWith("s") ? `${n}'` : `${n}'s`;
}

/** Fit a short line of text into the pocket. */
export function pocketFontSize(text: string, base: number, maxWidth = 64): number {
  if (!text) return base;
  return Math.max(4.5, Math.min(base, maxWidth / (text.length * 0.56)));
}

export function pocketLines(s: ShirtInfo): { text: string; size: number; weight: number }[] {
  const lines: { text: string; size: number; weight: number }[] = [];
  if (s.owner_name) lines.push({ text: s.owner_name, size: pocketFontSize(s.owner_name, 11), weight: 700 });
  if (s.department) lines.push({ text: s.department, size: pocketFontSize(s.department, 8), weight: 500 });
  if (s.school) lines.push({ text: s.school, size: pocketFontSize(s.school, 8), weight: 500 });
  return lines;
}

export const POCKET_LINE_Y = [150, 165, 179];

export function typedTextLength(text: string, font: FontKey): number | undefined {
  const meta = FONT_META[font];
  const est = text.length * meta.size * meta.k;
  return est > 960 ? 960 : undefined;
}

export function sigTransform(sig: Pick<Sig, "x" | "y" | "w" | "r">): string {
  const s = placeOnShirt(sig);
  const cx = (s.x / 100) * SHIRT_W;
  const cy = (s.y / 100) * SHIRT_H;
  const k = ((s.w / 100) * SHIRT_W) / BOX_W;
  return `translate(${cx} ${cy}) rotate(${s.r}) scale(${k}) translate(${-BOX_W / 2} ${-BOX_H / 2})`;
}

// ---------- keeping signatures on the fabric ----------
// Simplified outline of the shirt (in shirt px) used for hit-testing.
const SHIRT_POLY: [number, number][] = [
  [228, 30], [300, 56], [372, 30], [440, 45], [585, 142], [532, 246], [456, 210], [454, 420],
  [460, 612], [300, 622], [140, 612], [146, 420], [144, 210], [68, 246], [15, 142], [160, 45],
];

function inPoly(x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = SHIRT_POLY.length - 1; i < SHIRT_POLY.length; j = i++) {
    const [xi, yi] = SHIRT_POLY[i];
    const [xj, yj] = SHIRT_POLY[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const MARGIN = 22;
function onFabric(x: number, y: number): boolean {
  return (
    inPoly(x, y) &&
    inPoly(x - MARGIN, y) &&
    inPoly(x + MARGIN, y) &&
    inPoly(x, y - MARGIN) &&
    inPoly(x, y + MARGIN)
  );
}

/** Move a signature centre (in %) onto the shirt if it falls off the edge. */
export function keepOnShirt(xPct: number, yPct: number): { x: number; y: number } {
  const px = (xPct / 100) * SHIRT_W;
  const py = (yPct / 100) * SHIRT_H;
  if (onFabric(px, py)) return { x: xPct, y: yPct };
  const [cx, cy] = [300, 400];
  for (let t = 0.02; t <= 1; t += 0.02) {
    const nx = px + (cx - px) * t;
    const ny = py + (cy - py) * t;
    if (onFabric(nx, ny)) return { x: (nx / SHIRT_W) * 100, y: (ny / SHIRT_H) * 100 };
  }
  return { x: 50, y: 62.5 };
}

export function placeOnShirt<T extends { x: number; y: number }>(s: T): T {
  const p = keepOnShirt(s.x, s.y);
  return p.x === s.x && p.y === s.y ? s : { ...s, x: p.x, y: p.y };
}

// ---------- signing window ----------
export type SigningState = "not_open" | "open" | "closed";

export function signingState(
  s: { signing_opens_at: string | null; signing_closes_at: string | null },
  now: number,
): SigningState {
  if (!s.signing_opens_at || !s.signing_closes_at) return "not_open";
  if (now < Date.parse(s.signing_opens_at)) return "not_open";
  if (now >= Date.parse(s.signing_closes_at)) return "closed";
  return "open";
}

export function formatRemaining(ms: number): string {
  if (ms <= 0) return "0m";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// ---------- base shirt artwork (shared by the SVG view and the image export) ----------
export function baseShirtMarkup(color: string, side: Side): string {
  const dark = isDark(color);
  const line = dark ? "rgba(255,255,255,0.28)" : "rgba(0,0,0,0.38)";
  const stitch = dark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.2)";
  const collar = tone(color, 0.14);
  const path = SHIRT_PATH[side];
  const neck = side === "front" ? "M228 30 Q300 98 372 30" : "M228 30 Q300 54 372 30";
  const neckInner = side === "front" ? "M238 36 Q300 88 362 36" : "M238 36 Q300 56 362 36";
  const gid = `shade-${side}`;
  let s = `<defs><linearGradient id="${gid}" x1="0" x2="1" y1="0" y2="0">
<stop offset="0" stop-color="#000" stop-opacity="0.16"/><stop offset="0.22" stop-color="#000" stop-opacity="0"/>
<stop offset="0.78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.16"/>
</linearGradient></defs>`;
  s += `<path d="${path}" fill="${color}"/>`;
  s += `<path d="${path}" fill="url(#${gid})"/>`;
  // sleeve seams + folds
  s += `<path d="M160 45 Q150 125 144 210" fill="none" stroke="${stitch}" stroke-width="2"/>`;
  s += `<path d="M440 45 Q450 125 456 210" fill="none" stroke="${stitch}" stroke-width="2"/>`;
  s += `<path d="M27 160 L79 238" fill="none" stroke="${stitch}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  s += `<path d="M573 160 L521 238" fill="none" stroke="${stitch}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  s += `<path d="M146 596 Q300 610 454 596" fill="none" stroke="${stitch}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  s += `<path d="M205 400 Q222 490 208 585" fill="none" stroke="#000" stroke-opacity="0.06" stroke-width="6" stroke-linecap="round"/>`;
  s += `<path d="M398 380 Q384 470 396 570" fill="none" stroke="#000" stroke-opacity="0.05" stroke-width="6" stroke-linecap="round"/>`;
  // collar
  s += `<path d="${neck}" fill="none" stroke="${collar}" stroke-width="13" stroke-linecap="round"/>`;
  s += `<path d="${neckInner}" fill="none" stroke="${stitch}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  if (side === "front") {
    const p = POCKET;
    s += `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="5" fill="${color}" stroke="${line}" stroke-width="1.8"/>`;
    s += `<path d="M${p.x} ${p.y + 12} H${p.x + p.w}" stroke="${stitch}" stroke-width="1.4" stroke-dasharray="3 3"/>`;
    s += `<rect x="${p.x + 4}" y="${p.y + 4}" width="${p.w - 8}" height="${p.h - 8}" rx="3" fill="none" stroke="${stitch}" stroke-width="1" stroke-dasharray="3 3"/>`;
  } else {
    s += `<rect x="288" y="40" width="24" height="11" rx="2" fill="#ff6b00"/>`;
  }
  s += `<path d="${path}" fill="none" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>`;
  return s;
}

export function baseShirtSvg(color: string, side: Side): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SHIRT_W} ${SHIRT_H}" width="${SHIRT_W}" height="${SHIRT_H}">${baseShirtMarkup(color, side)}</svg>`;
}
