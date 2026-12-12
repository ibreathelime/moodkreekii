import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Grid3x3,
  Maximize,
  Minus,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { CanvasItem, ProjectInfo } from "@/lib/moodboard";
import type { BoardSettings, InfoPlacement } from "@/lib/board-presets";
import { BoardInfoBlock } from "./BoardInfoBlock";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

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
  width: number;
  height: number;
  info: ProjectInfo;
  settings: BoardSettings;
  onSettingsChange: (patch: Partial<BoardSettings>) => void;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  onAddPage: () => void;
  onRemovePage: () => void;
  readOnly: boolean;
  onDuplicate: (id: string) => void;
};

type Drag =
  | { mode: "move"; id: string; startX: number; startY: number; origX: number; origY: number }
  | { mode: "info"; startX: number; startY: number; origX: number; origY: number }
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
const GRID = 20;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 3;
const CORNERS = [
  { key: "nw", cls: "-top-1.5 -left-1.5 cursor-nwse-resize" },
  { key: "ne", cls: "-top-1.5 -right-1.5 cursor-nesw-resize" },
  { key: "sw", cls: "-bottom-1.5 -left-1.5 cursor-nesw-resize" },
  { key: "se", cls: "-bottom-1.5 -right-1.5 cursor-nwse-resize" },
] as const;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function CanvasWorkspace({
  items,
  canvasRef,
  selectedId,
  onSelect,
  onUpdate,
  onRemove,
  onBeforeChange,
  onDropAsset,
  width,
  height,
  info,
  settings,
  onSettingsChange,
  page,
  pageCount,
  onPageChange,
  onAddPage,
  onRemovePage,
  readOnly,
  onDuplicate,
}: Props) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const [zoom, setZoom] = useState(1);
  const [snap, setSnap] = useState(true);
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  dragRef.current = drag;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const snapRef = useRef(snap);
  snapRef.current = snap;
  const dirtyRef = useRef(false);
  const beforeRef = useRef(onBeforeChange);
  beforeRef.current = onBeforeChange;
  const settingsRef = useRef(onSettingsChange);
  settingsRef.current = onSettingsChange;

  /** remembers the last visible placement so the toggle can restore it */
  const infoVisible = settings.infoPlacement !== "none";
  const lastPlacementRef = useRef<InfoPlacement>("bottom");
  if (infoVisible) lastPlacementRef.current = settings.infoPlacement;

  /** true once the user picks their own zoom — stops auto-fit from fighting them */
  const manualZoomRef = useRef(false);

  const fitToScreen = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const pad = el.clientWidth < 640 ? 32 : 96;
    const next = Math.min((el.clientWidth - pad) / width, (el.clientHeight - pad) / height);
    manualZoomRef.current = false;
    setZoom(clamp(next, MIN_ZOOM, MAX_ZOOM));
  }, [width, height]);

  const setManualZoom = useCallback((update: (z: number) => number) => {
    manualZoomRef.current = true;
    setZoom((z) => clamp(update(z), MIN_ZOOM, MAX_ZOOM));
  }, []);

  // refit whenever the board dimensions change
  useLayoutEffect(() => {
    fitToScreen();
  }, [fitToScreen]);

  // refit on viewport resize, but never override a manual zoom level
  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (!manualZoomRef.current) fitToScreen();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitToScreen]);

  // wheel zoom (native listener so preventDefault works — also covers trackpad pinch)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      manualZoomRef.current = true;
      setZoom((z) => clamp(z * Math.exp(-dy * 0.0015), MIN_ZOOM, MAX_ZOOM));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // two-finger pinch zooms the board only — never the whole page
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const points = new Map<number, { x: number; y: number }>();
    let startDist = 0;
    let startZoom = 1;

    const dist = () => {
      const [a, b] = [...points.values()];
      if (!a || !b) return 0;
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (points.size === 2) {
        startDist = dist();
        startZoom = zoomRef.current;
        // a pinch is not a drag — drop any item gesture in progress
        setDrag(null);
        dirtyRef.current = false;
      }
    };

    const move = (e: PointerEvent) => {
      if (!points.has(e.pointerId)) return;
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (points.size < 2 || !startDist) return;
      e.preventDefault();
      const next = clamp((startZoom * dist()) / startDist, MIN_ZOOM, MAX_ZOOM);
      manualZoomRef.current = true;
      setZoom(next);
    };

    const up = (e: PointerEvent) => {
      points.delete(e.pointerId);
      if (points.size < 2) startDist = 0;
    };

    el.addEventListener("pointerdown", down, { capture: true });
    el.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down, { capture: true } as EventListenerOptions);
      el.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  // block the browser's own pinch-to-zoom while the finger is over the board
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener("gesturestart", stop as EventListener, { passive: false });
    el.addEventListener("gesturechange", stop as EventListener, { passive: false });
    return () => {
      el.removeEventListener("gesturestart", stop as EventListener);
      el.removeEventListener("gesturechange", stop as EventListener);
    };
  }, []);

  const handleMove = useCallback(
    (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const z = zoomRef.current || 1;
      const dx = (e.clientX - d.startX) / z;
      const dy = (e.clientY - d.startY) / z;
      if (!dirtyRef.current && (dx !== 0 || dy !== 0)) {
        dirtyRef.current = true;
        beforeRef.current();
      }
      const fix = (v: number) => (snapRef.current ? Math.round(v / GRID) * GRID : Math.round(v));

      if (d.mode === "info") {
        settingsRef.current({
          infoX: Math.max(0, fix(d.origX + dx)),
          infoY: Math.max(0, fix(d.origY + dy)),
        });
        return;
      }

      if (d.mode === "move") {
        onUpdate(d.id, { x: Math.max(0, fix(d.origX + dx)), y: Math.max(0, fix(d.origY + dy)) });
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
      onUpdate(d.id, {
        x: Math.max(0, fix(x)),
        y: Math.max(0, fix(y)),
        width: Math.max(MIN, fix(w)),
        height: Math.max(MIN, fix(h)),
      });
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

  const pageItems = items.filter((i) => (i.page ?? 0) === page);
  const noted = pageItems
    .filter((i) => (i.note ?? "").trim())
    .slice()
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const noteOrder = new Map(noted.map((i, idx) => [i.id, idx + 1] as const));
  const legend = settings.notesDisplay === "legend";
  const captions = settings.notesDisplay === "caption";

  return (
    <div
      ref={viewportRef}
      style={{ touchAction: "pan-x pan-y" }}
      className="relative min-w-0 flex-1 overflow-auto bg-canvas p-4 sm:p-8"
    >
      <div className="mx-auto" style={{ width: width * zoom, height: height * zoom }}>
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <div
              ref={canvasRef}
              data-export-surface
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) onSelect(null);
              }}
              onDragOver={(e) => {
                if (readOnly) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "copy";
              }}
              onDrop={(e) => {
                if (readOnly) return;
                e.preventDefault();
                const assetId = e.dataTransfer.getData("application/x-asset-id");
                if (!assetId) return;
                const rect = e.currentTarget.getBoundingClientRect();
                onDropAsset(assetId, (e.clientX - rect.left) / zoom, (e.clientY - rect.top) / zoom);
              }}
              style={{
                backgroundColor: "#ffffff",
                width,
                height,
                transform: `scale(${zoom})`,
                transformOrigin: "0 0",
              }}
              className="relative overflow-hidden rounded-xl nb-shadow-lg"
            >
              {snap && (
                <div
                  data-html2canvas-ignore
                  className="pointer-events-none absolute inset-0 opacity-[0.35]"
                  style={{
                    backgroundSize: `${GRID}px ${GRID}px`,
                    backgroundImage:
                      "linear-gradient(to right, rgba(0,0,0,.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,.06) 1px, transparent 1px)",
                  }}
                />
              )}

              {pageItems.length === 0 && (
                <p className="nb-label pointer-events-none absolute inset-x-0 top-1/2 text-center text-xs font-semibold text-muted-foreground">
                  Drag images from the library onto the board
                </p>
              )}

              {pageItems.map((item) => {
                const selected = item.id === selectedId;
                const note = item.note?.trim() ?? "";
                const noteIndex = noteOrder.get(item.id);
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
                      touchAction: "none",
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSelect(item.id);
                      if (readOnly) return;
                      if (e.pointerType !== "mouse") e.preventDefault();
                      setDrag({
                        mode: "move",
                        id: item.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: item.x,
                        origY: item.y,
                      });
                    }}
                    onContextMenu={() => onSelect(item.id)}
                    className={`group ${readOnly ? "cursor-pointer" : "cursor-move"} select-none ${
                      selected ? "rounded-[3px] outline outline-2 outline-primary" : ""
                    }`}
                  >
                    <img
                      src={item.src}
                      alt={item.name}
                      crossOrigin="anonymous"
                      draggable={false}
                      decoding="async"
                      className="pointer-events-none h-full w-full object-cover"
                    />

                    {note && captions && (
                      <div
                        data-note
                        style={{
                          position: "absolute",
                          left: 0,
                          right: 0,
                          bottom: 0,
                          padding: "6px 8px",
                          backgroundColor: "rgba(255,255,255,0.92)",
                          color: "#2b2118",
                          fontSize: 10,
                          lineHeight: 1.35,
                          maxHeight: "100%",
                          overflow: "hidden",
                          overflowWrap: "anywhere",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {item.noteCategory && (
                          <span
                            style={{
                              textTransform: "uppercase",
                              letterSpacing: "0.12em",
                              fontSize: 8,
                              color: "#a2957f",
                              marginRight: 6,
                            }}
                          >
                            {item.noteCategory}
                          </span>
                        )}
                        <span>{note}</span>
                      </div>
                    )}

                    {note && legend && noteIndex && (
                      <span
                        data-note
                        style={{
                          position: "absolute",
                          top: 6,
                          left: 6,
                          width: 20,
                          height: 20,
                          borderRadius: 999,
                          backgroundColor: "rgba(255,255,255,0.94)",
                          color: "#2b2118",
                          fontSize: 10,
                          fontWeight: 600,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {noteIndex}
                      </span>
                    )}

                    {selected && !readOnly && (
                      <>
                        <button
                          type="button"
                          aria-label="Remove from board"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={() => onRemove(item.id)}
                          data-html2canvas-ignore
                          style={{ touchAction: "none" }}
                          className="absolute -top-3 -right-3 grid h-11 w-11 place-items-center rounded-full border border-border bg-card nb-shadow hover:bg-destructive hover:text-destructive-foreground md:h-7 md:w-7 md:p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        {CORNERS.map((c) => (
                          <span
                            key={c.key}
                            data-html2canvas-ignore
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              if (e.pointerType !== "mouse") e.preventDefault();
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
                            style={{ touchAction: "none" }}
                            className={`absolute h-6 w-6 rounded-full border-2 border-primary bg-card md:h-2.5 md:w-2.5 md:border ${c.cls}`}
                          />
                        ))}
                      </>
                    )}
                  </div>
                );
              })}

              <BoardInfoBlock
                info={info}
                settings={settings}
                width={width}
                height={height}
                notes={
                  legend
                    ? noted.map((i, idx) => ({
                        index: idx + 1,
                        note: (i.note ?? "").trim(),
                        category: i.noteCategory ?? "",
                      }))
                    : []
                }
                onPointerDown={
                  !readOnly && settings.infoPlacement === "free"
                    ? (e) => {
                        e.stopPropagation();
                        onSelect(null);
                        if (e.pointerType !== "mouse") e.preventDefault();
                        setDrag({
                          mode: "info",
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: settings.infoX,
                          origY: settings.infoY,
                        });
                      }
                    : undefined
                }
              />
            </div>
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem
              disabled={!selectedId || readOnly}
              onSelect={() => selectedId && onDuplicate(selectedId)}
            >
              Duplicate image
            </ContextMenuItem>
            <ContextMenuItem
              disabled={!selectedId || readOnly}
              onSelect={() => selectedId && onRemove(selectedId)}
              className="text-destructive focus:text-destructive"
            >
              Delete image
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      </div>

      <div className="pointer-events-auto sticky bottom-20 z-20 mx-auto mt-4 flex w-full max-w-[calc(100vw-2rem)] flex-nowrap items-center justify-start gap-1 overflow-x-auto rounded-full border border-border bg-card/95 px-2 py-1.5 nb-shadow backdrop-blur md:w-fit md:max-w-full md:flex-wrap md:justify-center md:overflow-visible lg:bottom-2">
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => setManualZoom((z) => z / 1.2)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-muted md:h-7 md:w-7"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Reset to 100%"
          onClick={() => setManualZoom(() => 1)}
          className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-center text-xs font-semibold tabular-nums hover:bg-muted md:h-7 md:w-12"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => setManualZoom((z) => z * 1.2)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-muted md:h-7 md:w-7"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="Fit to screen"
          title="Fit to screen"
          onClick={fitToScreen}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-muted md:h-7 md:w-7"
        >
          <Maximize className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="Toggle snap to grid"
          title="Snap to grid"
          aria-pressed={snap}
          onClick={() => setSnap((s) => !s)}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-muted md:h-7 md:w-7 ${
            snap ? "bg-primary text-primary-foreground hover:bg-primary/90" : ""
          }`}
        >
          <Grid3x3 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="Toggle project info on board"
          title={infoVisible ? "Hide project info" : "Show project info"}
          aria-pressed={infoVisible}
          disabled={readOnly}
          onClick={() =>
            onSettingsChange({
              infoPlacement: infoVisible ? "none" : lastPlacementRef.current,
            })
          }
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-muted md:h-7 md:w-7 ${
            infoVisible ? "bg-primary text-primary-foreground hover:bg-primary/90" : ""
          }`}
        >
          {infoVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
        </button>

        <span aria-hidden className="mx-1 h-5 w-px bg-border" />

        <button
          type="button"
          aria-label="Previous page"
          disabled={page === 0}
          onClick={() => onPageChange(page - 1)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-muted disabled:opacity-35 md:h-7 md:w-7"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <span className="inline-flex h-11 shrink-0 items-center px-1 text-xs font-semibold tabular-nums md:h-auto">
          {page + 1}/{pageCount}
        </span>
        <button
          type="button"
          aria-label="Next page"
          disabled={page >= pageCount - 1}
          onClick={() => onPageChange(page + 1)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-muted disabled:opacity-35 md:h-7 md:w-7"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        {!readOnly && (
          <button
            type="button"
            aria-label="Add page"
            title="Add a page"
            onClick={onAddPage}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-muted md:h-7 md:w-7"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        )}
        {pageCount > 1 && !readOnly && (
          <button
            type="button"
            aria-label="Delete this page"
            title="Delete this page"
            onClick={onRemovePage}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-destructive hover:text-destructive-foreground md:h-7 md:w-7"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
