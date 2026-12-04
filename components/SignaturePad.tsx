"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { MAX_PATH_LEN, normalizeStrokes, strokesToPath, type Stroke } from "@/lib/strokes";
import { BOX_H, BOX_W, isDark } from "@/lib/shirt";

const MAX_POINTS = 4000;

export function SignaturePad({
  color,
  background,
  onChange,
}: {
  color: string;
  background: string;
  onChange: (paths: string | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const drawing = useRef(false);
  const [count, setCount] = useState(0);
  const [warning, setWarning] = useState<string | null>(null);

  const redraw = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    const k = c.width / BOX_W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.strokeStyle = color;
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const d = strokesToPath(strokes.current);
    if (d) ctx.stroke(new Path2D(d));
  }, [color]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientWidth * (BOX_H / BOX_W) * dpr);
      redraw();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(c);
    return () => ro.disconnect();
  }, [redraw]);

  const emit = () => {
    if (strokes.current.length === 0) {
      onChange(null);
      return;
    }
    const d = strokesToPath(normalizeStrokes(strokes.current));
    if (d.length > MAX_PATH_LEN) {
      setWarning("That signature is too detailed. Clear it and try a simpler one.");
      onChange(null);
      return;
    }
    setWarning(null);
    onChange(d);
  };

  const toPoint = (e: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - rect.left) / rect.width) * BOX_W, ((e.clientY - rect.top) / rect.height) * BOX_H];
  };

  const totalPoints = () => strokes.current.reduce((n, s) => n + s.length, 0);

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl ring-1 ring-white/15" style={{ background }}>
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair"
          style={{ aspectRatio: `${BOX_W} / ${BOX_H}`, touchAction: "none" }}
          onPointerDown={(e) => {
            e.preventDefault();
            if (totalPoints() > MAX_POINTS) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drawing.current = true;
            strokes.current.push([toPoint(e)]);
            setCount(strokes.current.length);
            redraw();
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            const st = strokes.current[strokes.current.length - 1];
            const p = toPoint(e);
            const last = st[st.length - 1];
            if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 3 || totalPoints() > MAX_POINTS) return;
            st.push(p);
            redraw();
          }}
          onPointerUp={() => {
            if (!drawing.current) return;
            drawing.current = false;
            emit();
          }}
          onPointerCancel={() => {
            drawing.current = false;
            emit();
          }}
        />
        <div
          className="pointer-events-none absolute inset-x-8 bottom-[22%] border-b border-dashed"
          style={{ borderColor: isDark(background) ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.2)" }}
        />
        {count === 0 && (
          <p
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm"
            style={{ color: isDark(background) ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.4)" }}
          >
            Sign here with your finger or mouse
          </p>
        )}
      </div>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          className="rounded-full px-3 py-1.5 text-sm text-white/70 ring-1 ring-white/15 hover:text-white disabled:opacity-30"
          disabled={count === 0}
          onClick={() => {
            strokes.current.pop();
            setCount(strokes.current.length);
            redraw();
            emit();
          }}
        >
          Undo
        </button>
        <button
          type="button"
          className="rounded-full px-3 py-1.5 text-sm text-white/70 ring-1 ring-white/15 hover:text-white disabled:opacity-30"
          disabled={count === 0}
          onClick={() => {
            strokes.current = [];
            setCount(0);
            redraw();
            emit();
          }}
        >
          Clear
        </button>
      </div>
      {warning && <p className="mt-2 text-sm text-red-400">{warning}</p>}
    </div>
  );
}
