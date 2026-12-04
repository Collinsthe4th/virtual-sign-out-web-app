"use client";

import { SIG_FAMILY, UI_FAMILY } from "./fontFamilies";
import {
  BOX_H,
  BOX_W,
  FONT_META,
  POCKET,
  POCKET_LINE_Y,
  SHIRT_H,
  SHIRT_PATH,
  SHIRT_W,
  SIG_STROKE,
  baseShirtSvg,
  classInk,
  classLabel,
  placeOnShirt,
  pocketLines,
  textOn,
  type ShirtInfo,
  type Side,
  type Sig,
} from "./shirt";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawSig(ctx: CanvasRenderingContext2D, sig: Sig) {
  const s = placeOnShirt(sig);
  ctx.save();
  ctx.translate((s.x / 100) * SHIRT_W, (s.y / 100) * SHIRT_H);
  ctx.rotate((s.r * Math.PI) / 180);
  const k = ((s.w / 100) * SHIRT_W) / BOX_W;
  ctx.scale(k, k);
  ctx.translate(-BOX_W / 2, -BOX_H / 2);
  if (s.kind === "draw" && s.paths) {
    ctx.strokeStyle = s.color;
    ctx.lineWidth = SIG_STROKE;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(new Path2D(s.paths));
  } else if (s.kind === "type" && s.text && s.font) {
    const meta = FONT_META[s.font];
    ctx.font = `${meta.weight} ${meta.size}px ${SIG_FAMILY[s.font]}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = s.color;
    const w = ctx.measureText(s.text).width;
    if (w > 960) {
      ctx.translate(BOX_W / 2, 0);
      ctx.scale(960 / w, 1);
      ctx.translate(-BOX_W / 2, 0);
    }
    ctx.fillText(s.text, BOX_W / 2, BOX_H / 2);
  }
  ctx.restore();
}

async function drawShirt(ctx: CanvasRenderingContext2D, shirt: ShirtInfo, side: Side, sigs: Sig[]) {
  const img = await loadImage(
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(baseShirtSvg(shirt.shirt_color, side)),
  );
  ctx.drawImage(img, 0, 0, SHIRT_W, SHIRT_H);

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  if (side === "front") {
    ctx.fillStyle = textOn(shirt.shirt_color);
    pocketLines(shirt).forEach((l, i) => {
      ctx.globalAlpha = i === 0 ? 0.95 : 0.75;
      ctx.font = `${l.weight} ${l.size}px ${UI_FAMILY.body}`;
      ctx.fillText(l.text, POCKET.x + POCKET.w / 2, POCKET_LINE_Y[i]);
    });
    ctx.globalAlpha = 1;
  }
  const label = classLabel(shirt.class_year);
  if (label && shirt.class_side === side) {
    ctx.save();
    ctx.fillStyle = classInk(shirt.shirt_color);
    if (side === "front") {
      ctx.translate(300, 335);
      ctx.rotate((-4 * Math.PI) / 180);
      ctx.font = `42px ${UI_FAMILY.marker}`;
      ctx.fillText(label, 0, 0);
    } else {
      ctx.translate(300, 280);
      ctx.rotate((-4 * Math.PI) / 180);
      ctx.font = `48px ${UI_FAMILY.marker}`;
      ctx.fillText(label.replace(/ '\d+$/, ""), 0, -45);
      ctx.font = `116px ${UI_FAMILY.marker}`;
      ctx.fillText(label.match(/'\d+$/)?.[0] ?? "", 0, 60);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.clip(new Path2D(SHIRT_PATH[side]));
  sigs.filter((s) => s.side === side).forEach((s) => drawSig(ctx, s));
  ctx.restore();
}

/** Render both sides of the shirt to a PNG, ready to download or share. */
export async function renderShirtImage(shirt: ShirtInfo, sigs: Sig[], title: string): Promise<Blob> {
  const families = new Set<string>([UI_FAMILY.body, UI_FAMILY.display, UI_FAMILY.marker]);
  sigs.forEach((s) => s.font && families.add(SIG_FAMILY[s.font]));
  await Promise.all(
    [...families].map((f) => document.fonts.load(`40px ${f}`).catch(() => undefined)),
  );
  await document.fonts.ready;

  const W = 1360;
  const H = 900;
  const S = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * S;
  canvas.height = H * S;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(S, S);

  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 0, 50, W / 2, 0, 700);
  glow.addColorStop(0, "rgba(255,107,0,0.25)");
  glow.addColorStop(1, "rgba(255,107,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 40px ${UI_FAMILY.display}`;
  ctx.fillText(title, W / 2, 64);
  ctx.fillStyle = "#ff6b00";
  ctx.font = `500 20px ${UI_FAMILY.body}`;
  ctx.fillText(`Signed by ${sigs.length} ${sigs.length === 1 ? "person" : "people"}`, W / 2, 100);

  const sides: [Side, number][] = [
    ["front", 60],
    ["back", 700],
  ];
  for (const [side, ox] of sides) {
    ctx.save();
    ctx.translate(ox, 130);
    await drawShirt(ctx, shirt, side, sigs);
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = `700 16px ${UI_FAMILY.body}`;
    ctx.textAlign = "center";
    ctx.fillText(side.toUpperCase(), ox + SHIRT_W / 2, 805);
  }

  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = `500 15px ${UI_FAMILY.body}`;
  ctx.fillText("Made with Sign My Shirt ✍️", W / 2, 865);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create image"))), "image/png"),
  );
}

export async function downloadOrShare(blob: Blob, filename: string, preferShare = false) {
  const file = new File([blob], filename, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (preferShare && nav.canShare && nav.canShare({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "My sign-out shirt" });
      return;
    } catch {
      // user cancelled: fall through to download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
