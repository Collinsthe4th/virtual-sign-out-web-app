import { ImageResponse } from "next/og";
import { SHIRT_PATH } from "@/lib/shirt";

export const alt = "Sign My Shirt: virtual sign-out shirts for final-year students";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: 70,
          background: "linear-gradient(135deg, #0a0a0a 0%, #1a0d00 100%)",
          color: "white",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: 40 }}>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>
            <span style={{ color: "#ff6b00" }}>Sign</span>
            <span style={{ marginLeft: 10 }}>My Shirt</span>
          </div>
          <div style={{ display: "flex", fontSize: 70, fontWeight: 800, lineHeight: 1.05, marginTop: 24 }}>
            Your sign-out shirt, signed by everyone.
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "rgba(255,255,255,0.7)", marginTop: 24 }}>
            Share one link. Friends sign from anywhere.
          </div>
        </div>
        <svg width="400" height="427" viewBox="0 0 600 640">
          <path d={SHIRT_PATH.front} fill="#ffffff" stroke="#ff6b00" strokeWidth="6" />
          <path d="M170 300 Q220 220 270 300 T370 300 T440 280" fill="none" stroke="#111" strokeWidth="9" strokeLinecap="round" />
          <path d="M210 420 Q250 370 290 430 T380 410" fill="none" stroke="#ff6b00" strokeWidth="9" strokeLinecap="round" />
          <path d="M240 520 Q280 480 320 520 T400 500" fill="none" stroke="#1d4ed8" strokeWidth="9" strokeLinecap="round" />
        </svg>
      </div>
    ),
    size,
  );
}
