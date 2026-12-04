import { NextResponse, type NextRequest } from "next/server";
import { emailConfigured, sendNewSignatureEmail } from "@/lib/email";
import { DEVICE_COOKIE, hashValue, serverSecret, siteUrl } from "@/lib/server-utils";
import { createPublicClient } from "@/lib/supabase/server";
import { FONT_KEYS, keepOnShirt, type Bank } from "@/lib/shirt";
import { MAX_PATH_LEN, PATH_RE } from "@/lib/strokes";

export const runtime = "nodejs";

const HEX = /^#[0-9a-fA-F]{6}$/;

function num(v: unknown, lo: number, hi: number): number | null {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
}

function bad(error = "invalid", status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return bad();

  // Bots fill the hidden "website" field.
  if (typeof body.website === "string" && body.website.trim() !== "") return bad();

  const slug = typeof body.slug === "string" ? body.slug : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 280) : null;
  const kind = body.kind === "draw" || body.kind === "type" ? body.kind : null;
  const paths = typeof body.paths === "string" ? body.paths : null;
  const text = typeof body.text === "string" ? body.text.trim() : null;
  const font = typeof body.font === "string" && (FONT_KEYS as string[]).includes(body.font) ? body.font : null;
  const color = typeof body.color === "string" && HEX.test(body.color) ? body.color : null;
  const side = body.side === "front" || body.side === "back" ? body.side : null;
  const x = num(body.x, 0, 100);
  const y = num(body.y, 0, 100);
  const w = num(body.w, 8, 60);
  const r = num(body.r, -45, 45);

  if (!/^[a-z0-9]{4,32}$/.test(slug)) return bad("not_found", 404);
  if (!name || name.length > 60) return bad();
  if (!kind || !color || !side || x === null || y === null || w === null || r === null) return bad();
  if (kind === "draw" && (!paths || paths.length > MAX_PATH_LEN || !PATH_RE.test(paths))) return bad();
  if (kind === "type" && (!text || text.length > 40 || !font)) return bad();

  // Never store a signature that sits off the shirt.
  const placed = keepOnShirt(x, y);

  let device = req.cookies.get(DEVICE_COOKIE)?.value;
  let newDevice = false;
  if (!device) {
    device = crypto.randomUUID();
    newDevice = true;
  }
  const ip =
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "";

  const sb = createPublicClient();
  const { data, error } = await sb.rpc("sign_shirt", {
    p_secret: serverSecret(),
    p_slug: slug,
    p_device_hash: hashValue("device", device),
    p_ip_hash: ip ? hashValue("ip", ip) : null,
    p_name: name,
    p_message: message || null,
    p_kind: kind,
    p_paths: kind === "draw" ? paths : null,
    p_text: kind === "type" ? text : null,
    p_font: kind === "type" ? font : null,
    p_color: color,
    p_side: side,
    p_x: +placed.x.toFixed(2),
    p_y: +placed.y.toFixed(2),
    p_w: w,
    p_r: r,
  });

  if (error || !data) {
    console.error("sign_shirt failed", error);
    return bad("server", 500);
  }

  const result = data as {
    ok?: boolean;
    error?: string;
    signature_id?: string;
    bank?: Bank | null;
    owner_email?: string | null;
    notify?: boolean;
    owner_name?: string;
    total?: number;
  };

  if (!result.ok) {
    const status = result.error === "not_found" ? 404 : result.error === "rate_limited" ? 429 : 409;
    return bad(result.error ?? "invalid", status);
  }

  if (result.notify && result.owner_email && emailConfigured()) {
    try {
      await sendNewSignatureEmail({
        to: result.owner_email,
        ownerName: result.owner_name ?? "",
        signerName: name,
        message: message || null,
        total: result.total ?? 1,
        dashboardUrl: `${siteUrl()}/dashboard`,
      });
    } catch (e) {
      console.error("notification email failed", e);
    }
  }

  const res = NextResponse.json({ ok: true, id: result.signature_id, bank: result.bank ?? null });
  if (newDevice) {
    res.cookies.set(DEVICE_COOKIE, device, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return res;
}
