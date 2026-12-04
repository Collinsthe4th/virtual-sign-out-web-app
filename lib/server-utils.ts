import { createHash } from "node:crypto";
import { cache } from "react";
import { createPublicClient } from "./supabase/server";
import type { Bank, PublicShirt } from "./shirt";

export const DEVICE_COOKIE = "sms_device";

export function serverSecret(): string {
  const s = process.env.SMS_SERVER_SECRET;
  if (!s) throw new Error("SMS_SERVER_SECRET is not set");
  return s;
}

export function hashValue(kind: string, value: string): string {
  return createHash("sha256").update(`${kind}:${serverSecret()}:${value}`).digest("hex");
}

export const getPublicShirt = cache(async (slug: string): Promise<PublicShirt | null> => {
  if (!/^[a-z0-9]{4,32}$/.test(slug)) return null;
  const sb = createPublicClient();
  const { data, error } = await sb.rpc("get_shirt_public", { p_slug: slug });
  if (error || !data) return null;
  return data as PublicShirt;
});

export async function getSignerStatus(
  slug: string,
  device: string | undefined,
): Promise<{ signed: boolean; bank: Bank | null }> {
  if (!device) return { signed: false, bank: null };
  const sb = createPublicClient();
  const { data, error } = await sb.rpc("get_signer_status", {
    p_secret: serverSecret(),
    p_slug: slug,
    p_device_hash: hashValue("device", device),
  });
  if (error || !data) return { signed: false, bank: null };
  const d = data as { signed?: boolean; bank?: Bank | null };
  return { signed: !!d.signed, bank: d.bank ?? null };
}

export function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
