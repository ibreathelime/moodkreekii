import type { CanvasItem } from "@/lib/moodboard";
import type { LayoutStructure } from "@/lib/board-presets";

export type Area = { x: number; y: number; width: number; height: number };

/**
 * Arranges items into an overlapping editorial collage:
 * aspect ratios are preserved, row heights vary, rows and neighbours
 * overlap slightly and the composition is centred on the canvas.
 */
export function autoLayout(items: CanvasItem[], area: Area): CanvasItem[] {
  if (!items.length) return items;

  const PAD = 40;
  const W = Math.max(320, area.width - PAD * 2);

  // deterministic pseudo-random so a re-run of the same board feels stable
  let seed = items.length * 9301 + 49297;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  const ordered = items.map((item) => ({
    item,
    ratio: item.height / item.width || 1,
  }));

  const perRow = Math.max(2, Math.min(5, Math.round(Math.sqrt(ordered.length * 1.4))));
  const rows: (typeof ordered)[] = [];
  for (let i = 0; i < ordered.length; i += perRow) {
    rows.push(ordered.slice(i, i + perRow));
  }

  const OVERLAP_X = 0.09;
  const OVERLAP_Y = 0.12;

  const placed: CanvasItem[] = [];
  let y = 0;
  let z = 1;
  const rowHeights: number[] = [];

  for (const row of rows) {
    const unitWidth = row.reduce((sum, e) => sum + 1 / e.ratio, 0);
    const targetWidth = W * (1 + OVERLAP_X * (row.length - 1));
    const baseHeight = targetWidth / unitWidth;
    const rowScale = 0.9 + rand() * 0.25;
    const rowHeight = baseHeight * rowScale;

    let x = 0;
    row.forEach((entry, i) => {
      const scale = 0.85 + rand() * 0.35;
      const height = rowHeight * scale;
      const width = height / entry.ratio;
      const jitterY = (rand() - 0.5) * rowHeight * 0.22;
      placed.push({
        ...entry.item,
        x: Math.round(x),
        y: Math.round(y + jitterY),
        width: Math.round(width),
        height: Math.round(height),
        z: z++,
      });
      x += width - (i < row.length - 1 ? width * OVERLAP_X : 0);
    });

    const rowItems = placed.slice(placed.length - row.length);
    const rowWidth = Math.max(...rowItems.map((it) => it.x + it.width));
    const fit = W / rowWidth;
    let maxBottom = 0;
    for (const it of rowItems) {
      it.x = Math.round(it.x * fit);
      it.width = Math.round(it.width * fit);
      it.height = Math.round(it.height * fit);
      it.y = Math.round(y + (it.y - y) * fit);
      maxBottom = Math.max(maxBottom, it.y + it.height);
    }
    const height = maxBottom - y;
    rowHeights.push(height);
    y += height * (1 - OVERLAP_Y);
  }

  const totalHeight = y + (rowHeights[rowHeights.length - 1] ?? 0) * OVERLAP_Y;
  const offsetY = Math.max(PAD, (area.height - totalHeight) / 2);

  return placed.map((it) => ({
    ...it,
    x: area.x + Math.max(0, it.x + PAD),
    y: area.y + Math.max(0, it.y + offsetY),
  }));
}

/** Evenly spaced grid; extra items spill into additional rows of the same size. */
export function gridLayout(
  items: CanvasItem[],
  cols: number,
  rows: number,
  area: Area,
): CanvasItem[] {
  if (!items.length) return items;

  const PAD = 32;
  const GAP = 16;
  const usedRows = Math.max(rows, Math.ceil(items.length / cols));
  const cellW = (area.width - PAD * 2 - GAP * (cols - 1)) / cols;
  const cellH = (area.height - PAD * 2 - GAP * (rows - 1)) / rows;

  return items
    .map((item, i) => ({
      ...item,
      x: Math.round(area.x + PAD + (i % cols) * (cellW + GAP)),
      y: Math.round(area.y + PAD + Math.floor(i / cols) * (cellH + GAP)),
      width: Math.round(cellW),
      height: Math.round(cellH),
      z: i + 1,
    }))
    .slice(0, cols * usedRows);
}

/** Column masonry: aspect ratios preserved, shortest column wins. */
export function masonryLayout(items: CanvasItem[], area: Area): CanvasItem[] {
  if (!items.length) return items;
  const PAD = 32;
  const GAP = 16;
  const cols = Math.max(2, Math.min(5, Math.round(area.width / 380)));
  const colW = (area.width - PAD * 2 - GAP * (cols - 1)) / cols;
  const heights = new Array(cols).fill(0);

  const placed = items.map((item, i) => {
    const c = heights.indexOf(Math.min(...heights));
    const ratio = item.height / item.width || 1;
    const h = colW * ratio;
    const y = heights[c] as number;
    heights[c] = y + h + GAP;
    return {
      ...item,
      x: Math.round(area.x + PAD + c * (colW + GAP)),
      y: Math.round(area.y + PAD + y),
      width: Math.round(colW),
      height: Math.round(h),
      z: i + 1,
    };
  });

  // scale the tallest column to fit the area height
  const tallest = Math.max(...heights) - GAP;
  const avail = area.height - PAD * 2;
  if (tallest > avail) {
    const k = avail / tallest;
    for (const it of placed) {
      it.y = Math.round(area.y + PAD + (it.y - area.y - PAD) * k);
      it.height = Math.round(it.height * k);
      it.width = Math.round(it.width * k);
      it.x = Math.round(area.x + PAD + (it.x - area.x - PAD) * k);
    }
  }
  return placed;
}

/** One large feature image with the rest stacked beside / beneath it. */
export function heroLayout(items: CanvasItem[], area: Area): CanvasItem[] {
  if (!items.length) return items;
  const PAD = 32;
  const GAP = 16;
  const W = area.width - PAD * 2;
  const H = area.height - PAD * 2;
  const [hero, ...rest] = items;
  if (!rest.length) {
    return [{ ...hero!, x: area.x + PAD, y: area.y + PAD, width: W, height: H, z: 1 }];
  }

  const portrait = H > W;
  const heroMain = portrait ? H * 0.6 : W * 0.62;
  const sideCount = Math.min(rest.length, portrait ? 3 : 4);
  const rows = Math.ceil(rest.length / (portrait ? sideCount : 1));

  const placed: CanvasItem[] = [
    {
      ...hero!,
      x: area.x + PAD,
      y: area.y + PAD,
      width: Math.round(portrait ? W : heroMain),
      height: Math.round(portrait ? heroMain : H),
      z: 1,
    },
  ];

  if (portrait) {
    const stripY = area.y + PAD + heroMain + GAP;
    const stripH = H - heroMain - GAP;
    const perRow = Math.ceil(rest.length / rows);
    const cellW = (W - GAP * (perRow - 1)) / perRow;
    const cellH = (stripH - GAP * (rows - 1)) / rows;
    rest.forEach((item, i) => {
      placed.push({
        ...item,
        x: Math.round(area.x + PAD + (i % perRow) * (cellW + GAP)),
        y: Math.round(stripY + Math.floor(i / perRow) * (cellH + GAP)),
        width: Math.round(cellW),
        height: Math.round(cellH),
        z: i + 2,
      });
    });
  } else {
    const colX = area.x + PAD + heroMain + GAP;
    const colW = W - heroMain - GAP;
    const cellH = (H - GAP * (rest.length - 1)) / rest.length;
    rest.forEach((item, i) => {
      placed.push({
        ...item,
        x: Math.round(colX),
        y: Math.round(area.y + PAD + i * (cellH + GAP)),
        width: Math.round(colW),
        height: Math.round(cellH),
        z: i + 2,
      });
    });
  }
  return placed;
}

/** Even horizontal bands, images sized to fill each row. */
export function stripLayout(items: CanvasItem[], area: Area): CanvasItem[] {
  if (!items.length) return items;
  const PAD = 32;
  const GAP = 12;
  const rows = Math.max(1, Math.min(4, Math.round(Math.sqrt(items.length))));
  const perRow = Math.ceil(items.length / rows);
  const rowH = (area.height - PAD * 2 - GAP * (rows - 1)) / rows;
  const placed: CanvasItem[] = [];

  for (let r = 0; r < rows; r++) {
    const row = items.slice(r * perRow, (r + 1) * perRow);
    if (!row.length) continue;
    const ratios = row.map((it) => it.width / it.height || 1);
    const total = ratios.reduce((a, b) => a + b, 0);
    const avail = area.width - PAD * 2 - GAP * (row.length - 1);
    let x = area.x + PAD;
    row.forEach((item, i) => {
      const w = (avail * (ratios[i] as number)) / total;
      placed.push({
        ...item,
        x: Math.round(x),
        y: Math.round(area.y + PAD + r * (rowH + GAP)),
        width: Math.round(w),
        height: Math.round(rowH),
        z: placed.length + 1,
      });
      x += w + GAP;
    });
  }
  return placed;
}

export function applyLayout(
  structure: LayoutStructure,
  items: CanvasItem[],
  area: Area,
): CanvasItem[] {
  if (structure.startsWith("grid-")) {
    const [cols, rows] = structure.slice(5).split("x").map(Number);
    return gridLayout(items, cols || 3, rows || 3, area);
  }
  if (structure === "masonry") return masonryLayout(items, area);
  if (structure === "hero") return heroLayout(items, area);
  if (structure === "strip") return stripLayout(items, area);
  return autoLayout(items, area);
}
