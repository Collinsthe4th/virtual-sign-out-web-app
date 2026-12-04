import { ImageResponse } from "next/og";
import { getPublicShirt } from "@/lib/server-utils";
import { SHIRT_PATH, classLabel, placeOnShirt, possessive } from "@/lib/shirt";

export const alt = "Sign my sign-out shirt";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> | { slug: string } }) {
  const { slug } = await params;
  const shirt = await getPublicShirt(slug);
  const name = shirt?.owner_name || "my";
  const cls = shirt ? classLabel(shirt.class_year) : "";
  const color = shirt?.shirt_color ?? "#ffffff";
  const drawn = (shirt?.signatures ?? []).filter((s) => s.side === "front" && s.kind === "draw" && s.paths).slice(0, 30);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "linear-gradient(135deg, #0a0a0a 0%, #1a0d00 100%)",
          color: "white",
          padding: 64,
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: 40 }}>
          <div style={{ display: "flex", fontSize: 30, color: "#ff6b00", fontWeight: 700 }}>✍️ Sign My Shirt</div>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 800, lineHeight: 1.05, marginTop: 24 }}>
            {name === "my" ? "Sign my shirt!" : `Sign ${possessive(name)} shirt!`}
          </div>
          {cls ? (
            <div style={{ display: "flex", fontSize: 40, color: "#ff6b00", marginTop: 20, fontWeight: 700 }}>{cls} 🎓</div>
          ) : null}
          <div style={{ display: "flex", fontSize: 28, color: "rgba(255,255,255,0.7)", marginTop: 28 }}>
            Tap the link, add your name and signature. Open for 24 hours only.
          </div>
        </div>
        <svg width="420" height="448" viewBox="0 0 600 640">
          <path d={SHIRT_PATH.front} fill={color} stroke="#ff6b00" strokeWidth="6" />
          {drawn.map((sig) => {
            const s = placeOnShirt(sig);
            const cx = (s.x / 100) * 600;
            const cy = (s.y / 100) * 640;
            const k = ((s.w / 100) * 600) / 1000;
            return (
              <g key={s.id} transform={`translate(${cx} ${cy}) rotate(${s.r}) scale(${k}) translate(-500 -200)`}>
                <path d={s.paths!} fill="none" stroke={s.color} strokeWidth="16" strokeLinecap="round" />
              </g>
            );
          })}
          {drawn.length === 0 ? (
            <path
              d="M200 320 Q240 250 280 320 T360 320 T420 300"
              fill="none"
              stroke="#ff6b00"
              strokeWidth="10"
              strokeLinecap="round"
            />
          ) : null}
        </svg>
      </div>
    ),
    size,
  );
}
