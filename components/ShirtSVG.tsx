"use client";

import { useId, type PointerEventHandler, type ReactNode, type Ref } from "react";
import { SIG_FAMILY, UI_FAMILY } from "@/lib/fontFamilies";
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
  baseShirtMarkup,
  classInk,
  classLabel,
  pocketLines,
  sigTransform,
  textOn,
  typedTextLength,
  type ShirtInfo,
  type Side,
  type Sig,
} from "@/lib/shirt";

type GlyphSig = Pick<Sig, "kind" | "paths" | "text" | "font" | "color">;

/** A signature drawn inside the 1000 x 400 signature box. */
export function SigGlyph({ sig }: { sig: GlyphSig }) {
  if (sig.kind === "draw" && sig.paths) {
    return (
      <path
        d={sig.paths}
        fill="none"
        stroke={sig.color}
        strokeWidth={SIG_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  if (sig.kind === "type" && sig.text && sig.font) {
    const meta = FONT_META[sig.font];
    const len = typedTextLength(sig.text, sig.font);
    return (
      <text
        x={BOX_W / 2}
        y={BOX_H / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily={SIG_FAMILY[sig.font]}
        fontWeight={meta.weight}
        fontSize={meta.size}
        fill={sig.color}
        textLength={len}
        lengthAdjust={len ? "spacingAndGlyphs" : undefined}
      >
        {sig.text}
      </text>
    );
  }
  return null;
}

export function ShirtSVG({
  shirt,
  side,
  signatures,
  overlay,
  svgRef,
  className,
  onPointerDown,
  interactive = false,
}: {
  shirt: ShirtInfo;
  side: Side;
  signatures: Sig[];
  overlay?: ReactNode;
  svgRef?: Ref<SVGSVGElement>;
  className?: string;
  onPointerDown?: PointerEventHandler<SVGSVGElement>;
  interactive?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ink = textOn(shirt.shirt_color);
  const classText = classLabel(shirt.class_year);
  const classColor = classInk(shirt.shirt_color);
  const lines = side === "front" ? pocketLines(shirt) : [];
  const sigs = signatures.filter((s) => s.side === side);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${SHIRT_W} ${SHIRT_H}`}
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      onPointerDown={onPointerDown}
      style={interactive ? { touchAction: "none" } : undefined}
      role="img"
      aria-label={`${side} of the shirt with ${sigs.length} signatures`}
    >
      <g dangerouslySetInnerHTML={{ __html: baseShirtMarkup(shirt.shirt_color, side) }} />

      {lines.map((l, i) => (
        <text
          key={i}
          x={POCKET.x + POCKET.w / 2}
          y={POCKET_LINE_Y[i]}
          textAnchor="middle"
          fontFamily={UI_FAMILY.body}
          fontWeight={l.weight}
          fontSize={l.size}
          fill={ink}
          opacity={i === 0 ? 0.95 : 0.75}
        >
          {l.text}
        </text>
      ))}

      {classText && shirt.class_side === side && side === "front" && (
        <text
          x={300}
          y={335}
          textAnchor="middle"
          fontFamily={UI_FAMILY.marker}
          fontSize={42}
          fill={classColor}
          transform="rotate(-4 300 335)"
        >
          {classText}
        </text>
      )}
      {classText && shirt.class_side === side && side === "back" && (
        <g transform="rotate(-4 300 280)" fontFamily={UI_FAMILY.marker} fill={classColor} textAnchor="middle">
          <text x={300} y={235} fontSize={48}>
            {classText.replace(/ '\d+$/, "")}
          </text>
          <text x={300} y={340} fontSize={116}>
            {classText.match(/'\d+$/)?.[0]}
          </text>
        </g>
      )}

      <defs>
        <clipPath id={`clip${id}`}>
          <path d={SHIRT_PATH[side]} />
        </clipPath>
      </defs>
      <g clipPath={`url(#clip${id})`}>
        {sigs.map((s) => (
          <g key={s.id} transform={sigTransform(s)}>
            <SigGlyph sig={s} />
          </g>
        ))}
        {overlay}
      </g>
    </svg>
  );
}
