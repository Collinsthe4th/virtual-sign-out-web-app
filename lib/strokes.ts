import { BOX_H, BOX_W } from "./shirt";

export type Pt = [number, number];
export type Stroke = Pt[];

/** Smooth quadratic path through the points of each stroke. */
export function strokesToPath(strokes: Stroke[]): string {
  const r = (n: number) => Math.round(n);
  const parts: string[] = [];
  for (const st of strokes) {
    if (st.length === 0) continue;
    const [x0, y0] = st[0];
    if (st.length === 1) {
      parts.push(`M${r(x0)} ${r(y0)}l0.1 0`);
      continue;
    }
    let d = `M${r(x0)} ${r(y0)}`;
    for (let i = 1; i < st.length - 1; i++) {
      const [x, y] = st[i];
      const [nx, ny] = st[i + 1];
      d += `Q${r(x)} ${r(y)} ${r((x + nx) / 2)} ${r((y + ny) / 2)}`;
    }
    const [lx, ly] = st[st.length - 1];
    d += `L${r(lx)} ${r(ly)}`;
    parts.push(d);
  }
  return parts.join("");
}

/** Scale and centre the drawing so it fills the signature box. */
export function normalizeStrokes(strokes: Stroke[]): Stroke[] {
  const pts = strokes.flat();
  if (pts.length === 0) return strokes;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x); minY = Math.min(minY, y);
    maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
  }
  const bw = Math.max(maxX - minX, 1);
  const bh = Math.max(maxY - minY, 1);
  const scale = Math.min((BOX_W - 80) / bw, (BOX_H - 60) / bh, 3);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return strokes.map((st) =>
    st.map(([x, y]) => [(x - cx) * scale + BOX_W / 2, (y - cy) * scale + BOX_H / 2] as Pt),
  );
}

export const PATH_RE = /^[MLQl0-9.\s-]+$/;
export const MAX_PATH_LEN = 40000;
