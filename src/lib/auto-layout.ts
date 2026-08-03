import type { CanvasItem } from "@/lib/moodboard";

/**
 * Arranges items into an overlapping editorial collage:
 * aspect ratios are preserved, row heights vary, rows and neighbours
 * overlap slightly and the composition is centred on the canvas.
 */
export function autoLayout(
  items: CanvasItem[],
  canvasWidth: number,
  canvasHeight: number,
): CanvasItem[] {
  if (!items.length) return items;

  const PAD = 48;
  const W = Math.max(320, canvasWidth - PAD * 2);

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

  // target ~3 items per row, scaled by count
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
    // width the row would need at unit height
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

    // normalise the row so it spans exactly W (keeps ratios, avoids dead space)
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
  const offsetY = Math.max(PAD, (canvasHeight - totalHeight) / 2);

  return placed.map((it) => ({
    ...it,
    x: Math.max(0, it.x + PAD),
    y: Math.max(0, it.y + offsetY),
  }));
}

/**
 * Arranges items into a clean, evenly spaced grid (e.g. 3 x 4).
 * Extra items spill into additional rows of the same size.
 */
export function gridLayout(
  items: CanvasItem[],
  cols: number,
  rows: number,
  canvasWidth: number,
  canvasHeight: number,
): CanvasItem[] {
  if (!items.length) return items;

  const PAD = 32;
  const GAP = 16;
  const usedRows = Math.max(rows, Math.ceil(items.length / cols));
  const cellW = (canvasWidth - PAD * 2 - GAP * (cols - 1)) / cols;
  const cellH = (canvasHeight - PAD * 2 - GAP * (rows - 1)) / rows;

  return items.map((item, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    return {
      ...item,
      x: Math.round(PAD + col * (cellW + GAP)),
      y: Math.round(PAD + row * (cellH + GAP)),
      width: Math.round(cellW),
      height: Math.round(cellH),
      z: i + 1,
    };
  }).slice(0, cols * usedRows);
}
