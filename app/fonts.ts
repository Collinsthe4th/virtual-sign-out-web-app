import { Caveat, Dancing_Script, Great_Vibes, Inter, Permanent_Marker, Space_Grotesk } from "next/font/google";

export const inter = Inter({ subsets: ["latin"], variable: "--nf-inter", display: "swap" });
export const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--nf-grotesk", display: "swap" });
export const caveat = Caveat({ subsets: ["latin"], weight: ["600"], variable: "--nf-caveat", display: "swap" });
export const dancing = Dancing_Script({ subsets: ["latin"], weight: ["600"], variable: "--nf-dancing", display: "swap" });
export const vibes = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--nf-vibes", display: "swap" });
export const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", variable: "--nf-marker", display: "swap" });

export const fontVariables = [inter, grotesk, caveat, dancing, vibes, marker].map((f) => f.variable).join(" ");
