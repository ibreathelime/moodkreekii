import { useCallback, useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import type { CanvasItem } from "@/lib/moodboard";

type Props = {
  items: CanvasItem[];
  canvasRef: React.RefObject<HTMLDivElement | null>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onUpdate: (id: string, patch: Partial<CanvasItem>) => void;
  onRemove: (id: string) => void;
  /** called once, right before the first mutation of a drag/resize gesture */
  onBeforeChange: () => void;
  onDropAsset: (assetId: string, x: number, y: number) => void;
};

type Drag =
  | { mode: "move"; id: string; startX: number; startY: number; origX: number; origY: number }
  | {
      mode: "resize";
      id: string;
      corner: "nw" | "ne" | "sw" | "se";
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    };

const MIN = 40;
const CORNERS = [
  { key: "nw", cls: "-top-1.5 -left-1.5 cursor-nwse-resize" },
  { key: "ne", cls: "-top-1.5 -right-1.5 cursor-nesw-resize" },
  { key: "sw", cls: "-bottom-1.5 -left-1.5 cursor-nesw-resize" },
  { key: "se", cls: "-bottom-1.5 -right-1.5 cursor-nwse-resize" },
] as const;

export function CanvasWorkspace({
  items,
  canvasRef,
  selectedId,
  onSelect,
  onUpdate,
  onRemove,
  onBeforeChange,
  onDropAsset,
}: Props) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  dragRef.current = drag;
  const dirtyRef = useRef(false);
  const beforeRef = useRef(onBeforeChange);
  beforeRef.current = onBeforeChange;

  const handleMove = useCallback(
    (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (!dirtyRef.current && (dx !== 0 || dy !== 0)) {
        dirtyRef.current = true;
        beforeRef.current();
      }

      if (d.mode === "move") {
        onUpdate(d.id, { x: Math.max(0, d.origX + dx), y: Math.max(0, d.origY + dy) });
        return;
      }

      let { origX: x, origY: y, origW: w, origH: h } = d;
      if (d.corner === "se") {
        w = d.origW + dx;
        h = d.origH + dy;
      } else if (d.corner === "sw") {
        w = d.origW - dx;
        h = d.origH + dy;
        x = d.origX + dx;
      } else if (d.corner === "ne") {
        w = d.origW + dx;
        h = d.origH - dy;
        y = d.origY + dy;
      } else {
        w = d.origW - dx;
        h = d.origH - dy;
        x = d.origX + dx;
        y = d.origY + dy;
      }
      if (w < MIN) {
        if (d.corner === "sw" || d.corner === "nw") x = d.origX + (d.origW - MIN);
        w = MIN;
      }
      if (h < MIN) {
        if (d.corner === "ne" || d.corner === "nw") y = d.origY + (d.origH - MIN);
        h = MIN;
      }
      onUpdate(d.id, { x: Math.max(0, x), y: Math.max(0, y), width: w, height: h });
    },
    [onUpdate],
  );

  useEffect(() => {
    if (!drag) return;
    const up = () => {
      dirtyRef.current = false;
      setDrag(null);
    };
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", up);
    };
  }, [drag, handleMove]);

  return (
    <div className="min-w-0 flex-1 overflow-auto bg-canvas p-6">
      <div
        ref={canvasRef}
        data-export-surface

        onPointerDown={(e) => {
          if (e.target === e.currentTarget) onSelect(null);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }}
        onDrop={(e) => {
          e.preventDefault();
          const assetId = e.dataTransfer.getData("application/x-asset-id");
          if (!assetId) return;
          const rect = e.currentTarget.getBoundingClientRect();
          onDropAsset(assetId, e.clientX - rect.left, e.clientY - rect.top);
        }}
        style={{ backgroundColor: "#ffffff", borderColor: "#000000" }}
        className="relative mx-auto h-[1400px] w-full max-w-[1200px] overflow-hidden border rounded-md shadow-[2px_2px_0_0_#000000]"

      >
        {items.length === 0 && (
          <p className="nb-label pointer-events-none absolute inset-x-0 top-1/2 text-center text-xs font-semibold text-muted-foreground">
            Drag images from the library onto the board
          </p>
        )}

        {items.map((item) => {
          const selected = item.id === selectedId;
          return (
            <div
              key={item.id}
              style={{
                position: "absolute",
                left: item.x,
                top: item.y,
                width: item.width,
                height: item.height,
                zIndex: item.z,
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelect(item.id);
                setDrag({
                  mode: "move",
                  id: item.id,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: item.x,
                  origY: item.y,
                });
              }}
              className={`group cursor-move select-none ${
                selected ? "rounded-[2px] outline outline-2 outline-primary" : ""
              }`}
            >
              <img
                src={item.src}
                alt={item.name}
                crossOrigin="anonymous"
                draggable={false}
                className="pointer-events-none h-full w-full object-cover"
              />

              {selected && (
                <>
                  <button
                    type="button"
                    aria-label="Remove from board"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => onRemove(item.id)}
                    data-html2canvas-ignore
                    className="absolute -top-3 -right-3 rounded-full border border-foreground bg-card p-1 hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  {CORNERS.map((c) => (
                    <span
                      key={c.key}
                      data-html2canvas-ignore
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setDrag({
                          mode: "resize",
                          id: item.id,
                          corner: c.key,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: item.x,
                          origY: item.y,
                          origW: item.width,
                          origH: item.height,
                        });
                      }}
                      className={`absolute h-2.5 w-2.5 rounded-full border border-foreground bg-primary ${c.cls}`}
                    />
                  ))}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
