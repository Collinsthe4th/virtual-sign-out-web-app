import { caveat, dancing, grotesk, inter, marker, vibes } from "@/app/fonts";
import type { FontKey } from "./shirt";

export const SIG_FAMILY: Record<FontKey, string> = {
  caveat: caveat.style.fontFamily,
  dancing: dancing.style.fontFamily,
  vibes: vibes.style.fontFamily,
  marker: marker.style.fontFamily,
};

export const UI_FAMILY = {
  body: inter.style.fontFamily,
  display: grotesk.style.fontFamily,
  marker: marker.style.fontFamily,
};
