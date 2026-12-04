import type { Metadata, Viewport } from "next";
import "./globals.css";
import { fontVariables } from "./fonts";
import { siteUrl } from "@/lib/server-utils";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Sign My Shirt: virtual sign-out shirts for final-year students",
    template: "%s · Sign My Shirt",
  },
  description:
    "Create a virtual sign-out shirt, share the link, and let friends and family sign it from anywhere. Made for final-year students.",
  openGraph: {
    siteName: "Sign My Shirt",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  );
}
