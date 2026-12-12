import { useRef, useState } from "react";
import { Check, ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Asset } from "@/lib/moodboard";
import {
  MOCK_ACCOUNT,
  MOCK_BOARDS,
  connectPinterest,
  importBoard,
  type PinterestBoard,
} from "@/lib/pinterest";

type Props = {
  assets: Asset[];
  onUpload: (files: FileList | null) => void;
  onRemove: (id: string) => void;
  onAdd: (asset: Asset) => void;
  onImport: (assets: Asset[]) => void;
  readOnly?: boolean;
};

type Tab = "uploads" | "imported";

export function AssetLibrary({
  assets,
  onUpload,
  onRemove,
  onAdd,
  onImport,
  readOnly = false,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<Tab>("uploads");
  const [account, setAccount] = useState<typeof MOCK_ACCOUNT | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);

  const uploads = assets.filter((a) => a.path);
  const imported = assets.filter((a) => !a.path);
  const visible = tab === "uploads" ? uploads : imported;

  const handleConnect = async () => {
    setConnecting(true);
    try {
      setAccount(await connectPinterest());
    } finally {
      setConnecting(false);
    }
  };

  const handleImport = async (board: PinterestBoard) => {
    setImportingId(board.id);
    try {
      const pins = await importBoard(board);
      onImport(pins);
      setTab("imported");
    } finally {
      setImportingId(null);
    }
  };

  return (
    <aside className="flex h-full min-h-0 w-full max-w-full shrink-0 flex-col border-r border-border bg-card md:w-64">
      <div className="shrink-0 border-b border-border bg-primary px-4 py-3">
        <h2 className="font-display text-xs font-semibold tracking-normal text-foreground">
          Asset library
        </h2>
      </div>

      <div className="shrink-0 p-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/*,.heic,.heif,.avif,.webp,.tiff,.bmp"
          multiple
          className="hidden"
          onChange={(e) => {
            onUpload(e.target.files);
            e.target.value = "";
          }}
        />
        <Button
          variant="outline"
          className="h-11 w-full md:h-9"
          onClick={() => inputRef.current?.click()}
          disabled={readOnly}
        >
          <ImagePlus className="h-4 w-4" />
          Upload images
        </Button>
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-1 px-3">
        {(
          [
            ["uploads", "Uploads", uploads.length],
            ["imported", "Imported", imported.length],
          ] as const
        ).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex h-11 items-center justify-center gap-1 rounded-md border border-border px-2 font-display text-[11px] leading-none font-semibold transition md:h-8 ${
              tab === key ? "nb-shadow-sm bg-secondary" : "bg-card hover:bg-muted"
            }`}
          >
            {label}
            <span className="text-muted-foreground">({count})</span>
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-3 pb-4">
        {visible.length === 0 ? (
          <p className="px-1 py-6 text-xs leading-relaxed font-medium">
            {tab === "uploads"
              ? "No assets yet. Upload images, then drag them onto the canvas."
              : "No imported saves yet. Connect Pinterest below and open a board."}
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-2">
            {visible.map((asset) => (
              <li key={asset.id} className="group relative">
                <img
                  src={asset.src}
                  alt={asset.name}
                  crossOrigin="anonymous"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("application/x-asset-id", asset.id);
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onDoubleClick={() => !readOnly && onAdd(asset)}
                  loading="lazy"
                  decoding="async"
                  className={`aspect-square w-full border border-border object-cover ${readOnly ? "" : "cursor-grab active:cursor-grabbing"}`}
                />
                <button
                  type="button"
                  aria-label={`Add ${asset.name} to board`}
                  onClick={() => onAdd(asset)}
                  disabled={readOnly}
                  className="absolute bottom-1 left-1 grid h-11 w-11 place-items-center rounded-md border border-border bg-card opacity-0 transition group-hover:opacity-100 hover:bg-secondary disabled:hidden md:h-7 md:w-7 md:p-1 md:opacity-0 max-md:opacity-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                {!readOnly && (
                  <button
                    type="button"
                    aria-label={`Remove ${asset.name}`}
                    onClick={() => onRemove(asset.id)}
                    className="absolute top-1 right-1 grid h-11 w-11 place-items-center border border-border bg-card opacity-0 transition group-hover:opacity-100 hover:bg-destructive hover:text-destructive-foreground md:h-7 md:w-7 md:p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-border p-3">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-display text-[11px] font-semibold tracking-normal">Pinterest</h3>
          {account && (
            <span className="flex items-center gap-1 border border-border bg-secondary px-1.5 py-0.5 text-[10px] font-semibold">
              <Check className="h-3 w-3" />
              {account.username}
            </span>
          )}
        </div>

        {!account ? (
          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={handleConnect}
            disabled={connecting || readOnly}
          >
            {connecting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {connecting ? "Connecting…" : "Connect Pinterest"}
          </Button>
        ) : (
          <ul className="grid max-h-52 grid-cols-2 gap-2 overflow-y-auto">
            {MOCK_BOARDS.map((board) => (
              <li key={board.id}>
                <button
                  type="button"
                  onClick={() => handleImport(board)}
                  disabled={importingId === board.id || readOnly}
                  className="group w-full text-left"
                >
                  <span className="relative block">
                    <img
                      src={board.cover}
                      alt=""
                      crossOrigin="anonymous"
                      className="aspect-square w-full border border-border object-cover transition group-hover:opacity-85"
                    />
                    {importingId === board.id && (
                      <span className="absolute inset-0 grid place-items-center bg-background/70">
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block truncate text-[11px] leading-tight font-bold">
                    {board.name}
                  </span>
                  <span className="block text-[10px] font-medium text-muted-foreground">
                    {board.pinCount} pins
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
