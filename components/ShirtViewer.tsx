"use client";

import { useState, type PointerEventHandler, type ReactNode, type Ref } from "react";
import { ShirtSVG } from "./ShirtSVG";
import type { ShirtInfo, Side, Sig } from "@/lib/shirt";

export function SideToggle({
  side,
  onChange,
  counts,
}: {
  side: Side;
  onChange: (s: Side) => void;
  counts?: Record<Side, number>;
}) {
  return (
    <div className="inline-flex rounded-full bg-white/5 p-1 ring-1 ring-white/10">
      {(["front", "back"] as Side[]).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold capitalize transition ${
            side === s ? "bg-brand text-black" : "text-white/70 hover:text-white"
          }`}
        >
          {s}
          {counts && <span className="ml-1.5 opacity-70">{counts[s]}</span>}
        </button>
      ))}
    </div>
  );
}

export function ShirtViewer({
  shirt,
  signatures,
  side: controlledSide,
  onSideChange,
  overlay,
  svgRef,
  onPointerDown,
  interactive,
  showZoom = true,
  toolbarExtra,
}: {
  shirt: ShirtInfo;
  signatures: Sig[];
  side?: Side;
  onSideChange?: (s: Side) => void;
  overlay?: ReactNode;
  svgRef?: Ref<SVGSVGElement>;
  onPointerDown?: PointerEventHandler<SVGSVGElement>;
  interactive?: boolean;
  showZoom?: boolean;
  toolbarExtra?: ReactNode;
}) {
  const [innerSide, setInnerSide] = useState<Side>("front");
  const side = controlledSide ?? innerSide;
  const setSide = (s: Side) => {
    setInnerSide(s);
    onSideChange?.(s);
  };
  const [zoom, setZoom] = useState(1);
  const counts = {
    front: signatures.filter((s) => s.side === "front").length,
    back: signatures.filter((s) => s.side === "back").length,
  };

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <SideToggle side={side} onChange={setSide} counts={counts} />
        <div className="flex items-center gap-2">
          {toolbarExtra}
          {showZoom && (
            <div className="inline-flex items-center rounded-full bg-white/5 ring-1 ring-white/10">
              <button
                type="button"
                aria-label="Zoom out"
                className="h-9 w-9 rounded-full text-lg text-white/80 hover:text-white disabled:opacity-30"
                onClick={() => setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)))}
                disabled={zoom <= 1}
              >
                −
              </button>
              <button
                type="button"
                className="min-w-12 text-xs font-semibold text-white/70"
                onClick={() => setZoom(1)}
                title="Reset zoom"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                className="h-9 w-9 rounded-full text-lg text-white/80 hover:text-white disabled:opacity-30"
                onClick={() => setZoom((z) => Math.min(4, +(z + 0.5).toFixed(1)))}
                disabled={zoom >= 4}
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="relative overflow-auto rounded-3xl bg-gradient-to-b from-white/[0.06] to-white/[0.02] ring-1 ring-white/10 overscroll-contain">
        <div style={{ width: `${zoom * 100}%` }} className="mx-auto p-3 transition-[width] duration-200">
          <ShirtSVG
            shirt={shirt}
            side={side}
            signatures={signatures}
            overlay={overlay}
            svgRef={svgRef}
            onPointerDown={onPointerDown}
            interactive={interactive}
            className="block h-auto w-full select-none"
          />
        </div>
      </div>
      {zoom > 1 && <p className="mt-2 text-center text-xs text-white/50">Scroll or swipe to look around the shirt.</p>}
    </div>
  );
}
