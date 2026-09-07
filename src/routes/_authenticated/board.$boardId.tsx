import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { AssetLibrary } from "@/components/moodboard/AssetLibrary";
import { CanvasWorkspace } from "@/components/moodboard/CanvasWorkspace";
import { ProjectInfoPanel } from "@/components/moodboard/ProjectInfoPanel";
import { TopBar } from "@/components/moodboard/TopBar";
import { supabase } from "@/integrations/supabase/client";
import { useHistory } from "@/hooks/useHistory";
import { applyLayout } from "@/lib/auto-layout";
import {
  DEFAULT_SETTINGS,
  contentArea,
  sizeById,
  type BoardSettings,
  type LayoutStructure,
} from "@/lib/board-presets";
import {
  DEFAULT_INFO,
  IMAGE_BUCKET,
  hydrateBoard,
  isSupportedImage,
  serializeAssets,
  serializeItems,
  slugify,
  uploadAsset,
  type Asset,
  type CanvasItem,
  type MoodboardRow,
  type ProjectInfo,
} from "@/lib/moodboard";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Images, PanelRight } from "lucide-react";
import type { ExportOptions } from "@/components/moodboard/ExportDialog";

const AUTOSAVE_DELAY = 1500;

export const Route = createFileRoute("/_authenticated/board/$boardId")({
  head: () => ({
    meta: [
      { title: "Moodboard Studio — Moodkreek" },
      {
        name: "description",
        content:
          "Arrange, resize and layer images on an open canvas, then save the board to your account or export it as a PNG.",
      },
      { property: "og:title", content: "Moodboard Studio — Moodkreek" },
      {
        property: "og:description",
        content:
          "Arrange, resize and layer images on an open canvas, then save the board to your account or export it as a PNG.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BoardPage,
});

const EXPORT_PATCH = `*, *::before, *::after {
  box-shadow: none !important;
  animation: none !important;
  transition: none !important;
}
[data-note] { color: #2b2118 !important; background-color: rgba(255,255,255,0.92) !important; }`;

async function captureCanvas(node: HTMLElement, scale: number) {
  const html2canvas = (await import("html2canvas-pro")).default;
  const rect = node.getBoundingClientRect();
  const width = node.offsetWidth || rect.width;
  const height = node.offsetHeight || rect.height;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return await html2canvas(node, {
    backgroundColor: "#ffffff",
    scale,
    useCORS: true,
    logging: false,
    width,
    height,
    windowWidth: Math.max(document.documentElement.clientWidth, width),
    windowHeight: Math.max(document.documentElement.clientHeight, height),
    onclone: (doc, element) => {
      // Only the cloned document is patched, so the live board never flashes.
      const patch = doc.createElement("style");
      patch.textContent = EXPORT_PATCH;
      doc.head.appendChild(patch);
      const el = element as HTMLElement;
      el.style.transform = "none";
      el.style.transformOrigin = "top left";
      el.style.margin = "0";
      el.style.width = `${width}px`;
      el.style.height = `${height}px`;
    },
  });
}


function BoardPage() {
  const { boardId } = Route.useParams();
  const navigate = useNavigate();

  const [assets, setAssets] = useState<Asset[]>([]);
  const [items, setItems] = useState<CanvasItem[]>([]);
  const [info, setInfo] = useState<ProjectInfo>(DEFAULT_INFO);
  const [settings, setSettings] = useState<BoardSettings>(DEFAULT_SETTINGS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(boardId !== "new");
  const [page, setPage] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const size = sizeById(settings.sizeId);

  const applyItems = useCallback((next: CanvasItem[]) => {
    setItems(next);
    setSelectedId(null);
  }, []);
  const history = useHistory(items, applyItems);
  const historyRef = useRef(history);
  historyRef.current = history;
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (cancelled) return;
      const user = data.user;
      setUserId(user?.id ?? null);

      if (boardId === "new") {
        setAssets([]);
        setItems([]);
        setSettings(DEFAULT_SETTINGS);
        setInfo({
          ...DEFAULT_INFO,
          userName: (user?.user_metadata?.full_name as string) || user?.email?.split("@")[0] || "",
        });
        setLoading(false);
        return;
      }

      const { data: row, error } = await supabase
        .from("moodboards")
        .select("*")
        .eq("id", boardId)
        .maybeSingle();

      if (cancelled) return;
      if (error || !row) {
        toast.error("That moodboard could not be found");
        navigate({ to: "/dashboard", replace: true });
        return;
      }

      const hydrated = await hydrateBoard(row as unknown as MoodboardRow);
      if (cancelled) return;
      setAssets(hydrated.assets);
      setItems(hydrated.items);
      setInfo(hydrated.info);
      setSettings(hydrated.settings);
      historyRef.current.reset();
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [boardId, navigate]);

  const nextZ = useCallback(
    () => items.reduce((max, i) => Math.max(max, i.z), 0) + 1,
    [items],
  );

  const placeAsset = useCallback((asset: Asset, x: number, y: number, targetPage = 0) => {
    historyRef.current.commit();
    const ratio = asset.height / asset.width || 1;
    const width = Math.min(280, asset.width);
    setItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        assetId: asset.id,
        path: asset.path,
        src: asset.src,
        name: asset.name,
        x: Math.max(0, x - width / 2),
        y: Math.max(0, y - (width * ratio) / 2),
        width,
        height: width * ratio,
        page: targetPage,
        z: prev.reduce((max, i) => Math.max(max, i.z), 0) + 1,
      },
    ]);
  }, []);

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length || !userId) return;
    const images = Array.from(files).filter(isSupportedImage);
    if (!images.length) {
      toast.error("Only image files are supported.");
      return;
    }
    try {
      const loaded = await Promise.all(images.map((file) => uploadAsset(file, userId)));
      setAssets((prev) => [...prev, ...loaded]);
      toast.success(`${loaded.length} image${loaded.length > 1 ? "s" : ""} added to library`);
    } catch {
      toast.error("Some images could not be uploaded.");
    }
  };


  const handleUpdate = useCallback((id: string, patch: Partial<CanvasItem>) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }, []);

  const handleSelect = useCallback(
    (id: string | null) => {
      setSelectedId(id);
      if (!id) return;
      const top = nextZ();
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target || target.z >= top - 1) return;
      historyRef.current.commit();
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, z: top } : i)));
    },
    [nextZ],
  );

  const saveBoard = useCallback(async ({
    thumbnail,
    notify,
    interactive,
  }: {
    thumbnail: boolean;
    notify: boolean;
    interactive: boolean;
  }) => {
    if (!userId) return;
    if (interactive) {
      setSelectedId(null);
      setSaving(true);
    }
    try {
      let thumbnailPath: string | null = null;
      const node = canvasRef.current;
      if (thumbnail && node && items.length) {
        try {
          const rendered = await captureCanvas(node, 0.5);
          const blob = await new Promise<Blob | null>((resolve) =>
            rendered.toBlob(resolve, "image/png", 0.9),
          );
          if (blob) {
            const path = `${userId}/thumbnails/${boardId === "new" ? crypto.randomUUID() : boardId}.png`;
            const { error } = await supabase.storage
              .from(IMAGE_BUCKET)
              .upload(path, blob, { contentType: "image/png", upsert: true });
            if (!error) thumbnailPath = path;
          }
        } catch {
          /* thumbnail is best-effort */
        }
      }

      const payload = {
        user_id: userId,
        name: info.name,
        description: info.description,
        collaborators: info.collaborators,
        user_name: info.userName,
        user_role: info.userRole,
        items: serializeItems(items),
        assets: serializeAssets(assets),
        settings,
        ...(thumbnailPath ? { thumbnail_url: thumbnailPath } : {}),
      };

      if (boardId === "new") {
        const { data, error } = await supabase
          .from("moodboards")
          .insert(payload)
          .select("id")
          .single();
        if (error) throw error;
        if (notify) toast.success("Board saved");
        navigate({
          to: "/board/$boardId",
          params: { boardId: (data as { id: string }).id },
          replace: true,
        });
      } else {
        const { error } = await supabase.from("moodboards").update(payload).eq("id", boardId);
        if (error) throw error;
        if (notify) toast.success("Board saved");
      }
    } catch (err) {
      if (notify) toast.error(err instanceof Error ? err.message : "Could not save the board");
    } finally {
      if (interactive) setSaving(false);
    }
  }, [assets, boardId, info, items, navigate, settings, userId]);

  const handleSave = () => {
    void saveBoard({ thumbnail: true, notify: true, interactive: true });
  };

  const initializedBoardRef = useRef<string | null>(null);
  useEffect(() => {
    if (loading || !userId) return;
    if (initializedBoardRef.current !== boardId) {
      initializedBoardRef.current = boardId;
      return;
    }

    const timer = window.setTimeout(() => {
      void saveBoard({ thumbnail: false, notify: false, interactive: false });
    }, AUTOSAVE_DELAY);
    return () => window.clearTimeout(timer);
  }, [assets, boardId, info, items, loading, saveBoard, settings, userId]);

  const handleLayout = (structure: LayoutStructure) => {
    const current = items.filter((i) => (i.page ?? 0) === page);
    if (!current.length) {
      toast.error("Add some images to the canvas first");
      return;
    }
    setSelectedId(null);
    historyRef.current.commit();
    const arranged = applyLayout(
      structure,
      current,
      contentArea(size.width, size.height, settings.infoPlacement),
    );
    const byId = new Map(arranged.map((i) => [i.id, i] as const));
    setItems((prev) => prev.map((i) => byId.get(i.id) ?? i));
    toast.success("Board rearranged");
  };

  const handleExport = async (options: ExportOptions) => {
    const node = canvasRef.current;
    if (!node) return;
    setSelectedId(null);
    setExporting(true);
    const startPage = page;
    const base = slugify(info.name);

    try {
      const targets =
        options.scope === "all"
          ? Array.from({ length: Math.max(1, settings.pageCount) }, (_, i) => i)
          : [startPage];

      const rendered: HTMLCanvasElement[] = [];
      for (const target of targets) {
        setPage(target);
        // let React paint the requested page before capturing it
        await new Promise((r) => setTimeout(r, 260));
        rendered.push(await captureCanvas(node, options.scale));
      }

      if (options.format === "pdf") {
        const { jsPDF } = await import("jspdf");
        const first = rendered[0]!;
        const pdf = new jsPDF({
          orientation: first.width >= first.height ? "landscape" : "portrait",
          unit: "px",
          format: [first.width, first.height],
        });
        rendered.forEach((canvas, index) => {
          if (index > 0) {
            pdf.addPage(
              [canvas.width, canvas.height],
              canvas.width >= canvas.height ? "landscape" : "portrait",
            );
          }
          pdf.addImage(
            canvas.toDataURL("image/jpeg", 0.95),
            "JPEG",
            0,
            0,
            canvas.width,
            canvas.height,
          );
        });
        pdf.save(`${base}.pdf`);
      } else {
        const mime = `image/${options.format}`;
        const ext = options.format === "jpeg" ? "jpg" : options.format;
        rendered.forEach((canvas, index) => {
          const link = document.createElement("a");
          link.download =
            rendered.length > 1 ? `${base}-page-${index + 1}.${ext}` : `${base}.${ext}`;
          link.href = canvas.toDataURL(mime, options.format === "png" ? 1 : options.quality);
          link.click();
        });
      }
      toast.success(`Exported as ${options.format.toUpperCase()}`);
    } catch (err) {
      console.error("export error", err);
      toast.error("Export failed. Please try again.");
    } finally {
      setPage(startPage);
      setExporting(false);
    }
  };

  const addPage = () => {
    const next = settings.pageCount + 1;
    setSettings((p) => ({ ...p, pageCount: next }));
    setPage(next - 1);
    toast.success(`Page ${next} added`);
  };

  const removePage = () => {
    if (settings.pageCount <= 1) return;
    historyRef.current.commit();
    setItems((prev) =>
      prev
        .filter((i) => (i.page ?? 0) !== page)
        .map((i) => ((i.page ?? 0) > page ? { ...i, page: (i.page ?? 0) - 1 } : i)),
    );
    const next = settings.pageCount - 1;
    setSettings((p) => ({ ...p, pageCount: next }));
    setPage((p) => Math.min(p, next - 1));
  };

  if (loading) {
    return (
      <div className="nb-label grid h-screen place-items-center bg-background text-xs font-semibold">
        Loading board…
      </div>
    );
  }

  const library = (
    <AssetLibrary
      assets={assets}
      onUpload={handleUpload}
      onRemove={(id) => {
        history.commit();
        setAssets((prev) => prev.filter((a) => a.id !== id));
        setItems((prev) => prev.filter((i) => i.assetId !== id));
      }}
      onAdd={(asset) => placeAsset(asset, size.width / 2, size.height / 2, page)}
      onImport={(imported) =>
        setAssets((prev) => [
          ...prev,
          ...imported.filter((a) => !prev.some((p) => p.id === a.id)),
        ])
      }
    />
  );

  const panel = (
    <ProjectInfoPanel
      info={info}
      onChange={(patch) => setInfo((p) => ({ ...p, ...patch }))}
      settings={settings}
      onSettingsChange={(patch) => setSettings((p) => ({ ...p, ...patch }))}
      selectedItem={items.find((i) => i.id === selectedId) ?? null}
      onItemChange={handleUpdate}
    />
  );

  return (

    <div className="flex h-screen flex-col overflow-hidden bg-background font-sans text-foreground">
      <TopBar
        boardName={info.name}
        userName={info.userName}
        userRole={info.userRole}
        onSave={handleSave}
        onExport={handleExport}
        onLayout={handleLayout}

        onUndo={history.undo}
        onRedo={history.redo}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        exporting={exporting}
        saving={saving}
        pageCount={settings.pageCount}
      />

      <div className="relative flex min-h-0 flex-1">
        <div className="hidden md:flex">{library}</div>

        <CanvasWorkspace
          items={items}
          canvasRef={canvasRef}
          selectedId={selectedId}
          onSelect={handleSelect}
          onUpdate={handleUpdate}
          onBeforeChange={history.commit}
          onRemove={(id) => {
            history.commit();
            setItems((prev) => prev.filter((i) => i.id !== id));
          }}
          onDropAsset={(assetId, x, y) => {
            const asset = assets.find((a) => a.id === assetId);
            if (asset) placeAsset(asset, x, y, page);
          }}
          width={size.width}
          height={size.height}
          info={info}
          settings={settings}
          onSettingsChange={(patch) => setSettings((p) => ({ ...p, ...patch }))}
          page={page}
          pageCount={settings.pageCount}
          onPageChange={setPage}
          onAddPage={addPage}
          onRemovePage={removePage}
        />

        <div className="hidden lg:flex">{panel}</div>

        {/* mobile: sidebars live in slide-over sheets, reachable from one bottom bar */}
        <div className="pb-safe pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-3 lg:hidden">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-border bg-card/95 px-2 py-1.5 nb-shadow backdrop-blur">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-9 rounded-full px-3"
                  aria-label="Open asset library"
                >
                  <Images className="h-4 w-4" />
                  Library
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[min(20rem,88vw)] p-0 sm:max-w-none">
                <SheetTitle className="sr-only">Asset library</SheetTitle>
                <div className="flex h-full">{library}</div>
              </SheetContent>
            </Sheet>

            <span aria-hidden className="h-5 w-px bg-border" />

            <Sheet>
              <SheetTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-9 rounded-full px-3"
                  aria-label="Open project info"
                >
                  <PanelRight className="h-4 w-4" />
                  Details
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[min(23rem,92vw)] p-0 sm:max-w-none">
                <SheetTitle className="sr-only">Project info</SheetTitle>
                <div className="flex h-full">{panel}</div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

    </div>
  );
}
