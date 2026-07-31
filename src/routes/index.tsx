import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { AssetLibrary } from "@/components/moodboard/AssetLibrary";
import { CanvasWorkspace } from "@/components/moodboard/CanvasWorkspace";
import { ProjectInfoPanel } from "@/components/moodboard/ProjectInfoPanel";
import { TopBar } from "@/components/moodboard/TopBar";
import {
  readImageFile,
  slugify,
  STORAGE_KEY,
  type Asset,
  type CanvasItem,
  type ProjectInfo,
} from "@/lib/moodboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Moodcreek — Visual Boards for Creative Teams" },
      {
        name: "description",
        content:
          "Build moodboards in the browser: upload images, drag them onto an infinite-feeling canvas, resize freely, and export a high-quality PNG.",
      },
      { property: "og:title", content: "Moodcreek — Visual Boards for Creative Teams" },
      {
        property: "og:description",
        content:
          "Build moodboards in the browser: upload images, drag them onto an infinite-feeling canvas, resize freely, and export a high-quality PNG.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MoodboardPage,
});

const DEFAULT_INFO: ProjectInfo = {
  name: "Untitled Moodboard",
  description: "",
  collaborators: "",
  userName: "You",
  userRole: "Designer",
};

function MoodboardPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [items, setItems] = useState<CanvasItem[]>([]);
  const [info, setInfo] = useState<ProjectInfo>(DEFAULT_INFO);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.assets) setAssets(saved.assets);
      if (saved.items) setItems(saved.items);
      if (saved.info) setInfo({ ...DEFAULT_INFO, ...saved.info });
    } catch {
      /* ignore corrupt state */
    }
  }, []);

  const nextZ = useCallback(
    () => items.reduce((max, i) => Math.max(max, i.z), 0) + 1,
    [items],
  );

  const placeAsset = useCallback(
    (asset: Asset, x: number, y: number) => {
      const ratio = asset.height / asset.width || 1;
      const width = Math.min(280, asset.width);
      setItems((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          assetId: asset.id,
          src: asset.src,
          name: asset.name,
          x: Math.max(0, x - width / 2),
          y: Math.max(0, y - (width * ratio) / 2),
          width,
          height: width * ratio,
          z: prev.reduce((max, i) => Math.max(max, i.z), 0) + 1,
        },
      ]);
    },
    [],
  );

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    const images = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!images.length) {
      toast.error("Only image files are supported.");
      return;
    }

    try {
      const loaded = await Promise.all(images.map(readImageFile));
      setAssets((prev) => [...prev, ...loaded]);
      toast.success(`${loaded.length} image${loaded.length > 1 ? "s" : ""} added to library`);
    } catch {
      toast.error("Some images could not be loaded.");
    }
  };

  const handleUpdate = useCallback((id: string, patch: Partial<CanvasItem>) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }, []);

  const handleSelect = useCallback(
    (id: string | null) => {
      setSelectedId(id);
      if (id) {
        const top = nextZ();
        setItems((prev) => prev.map((i) => (i.id === id && i.z < top - 1 ? { ...i, z: top } : i)));
      }
    },
    [nextZ],
  );

  const handleSave = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ assets, items, info }));
      toast.success("Board saved");
    } catch {
      toast.error("Could not save — the board may be too large for local storage.");
    }
  };

  const handleExport = async () => {
    const node = canvasRef.current;
    if (!node) return;
    setSelectedId(null);
    setExporting(true);
    // html2canvas cannot parse oklch() colors, so neutralise them with sRGB
    // fallbacks for the duration of the capture.
    const patch = document.createElement("style");
    patch.textContent = `*, *::before, *::after {
      color: #2b2620 !important;
      background-color: transparent !important;
      border-color: #e6e2da !important;
      outline-color: #e6e2da !important;
      box-shadow: none !important;
    }
    html, body { background-color: #ffffff !important; }
    [data-export-surface] { background-color: #ffffff !important; }`;
    document.head.appendChild(patch);

    try {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const html2canvas = (await import("html2canvas")).default;
      const rendered = await html2canvas(node, {
        backgroundColor: "#ffffff",
        scale: 2,
        useCORS: true,
        logging: false,
      });
      const link = document.createElement("a");
      link.download = `${slugify(info.name)}.png`;
      link.href = rendered.toDataURL("image/png", 1);
      link.click();
      toast.success("Exported as PNG");
    } catch (err) {
      console.error("export error", err);
      toast.error("Export failed. Please try again.");
    } finally {
      patch.remove();
      setExporting(false);
    }

  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background font-sans text-foreground">
      <TopBar
        boardName={info.name}
        userName={info.userName}
        userRole={info.userRole}
        onSave={handleSave}
        onExport={handleExport}
        exporting={exporting}
      />

      <div className="flex min-h-0 flex-1">
        <div className="hidden md:flex">
          <AssetLibrary
            assets={assets}
            onUpload={handleUpload}
            onRemove={(id) => {
              setAssets((prev) => prev.filter((a) => a.id !== id));
              setItems((prev) => prev.filter((i) => i.assetId !== id));
            }}
            onAdd={(asset) => placeAsset(asset, 300, 260)}
          />
        </div>

        <CanvasWorkspace
          items={items}
          canvasRef={canvasRef}
          selectedId={selectedId}
          onSelect={handleSelect}
          onUpdate={handleUpdate}
          onRemove={(id) => setItems((prev) => prev.filter((i) => i.id !== id))}
          onDropAsset={(assetId, x, y) => {
            const asset = assets.find((a) => a.id === assetId);
            if (asset) placeAsset(asset, x, y);
          }}
        />

        <div className="hidden lg:flex">
          <ProjectInfoPanel info={info} onChange={(patch) => setInfo((p) => ({ ...p, ...patch }))} />
        </div>
      </div>
    </div>
  );
}
