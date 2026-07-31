import { useRef } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Asset } from "@/lib/moodboard";

type Props = {
  assets: Asset[];
  onUpload: (files: FileList | null) => void;
  onRemove: (id: string) => void;
  onAdd: (asset: Asset) => void;
};

export function AssetLibrary({ assets, onUpload, onRemove, onAdd }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-border bg-card">
      <div className="border-b border-border px-4 py-3">
        <h2 className="font-display text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Asset library
        </h2>
      </div>

      <div className="p-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            onUpload(e.target.files);
            e.target.value = "";
          }}
        />
        <Button variant="outline" className="w-full" onClick={() => inputRef.current?.click()}>
          <ImagePlus className="h-4 w-4" />
          Upload images
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {assets.length === 0 ? (
          <p className="px-1 py-6 text-xs leading-relaxed text-muted-foreground">
            No assets yet. Upload images, then drag them onto the canvas.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-2">
            {assets.map((asset) => (
              <li key={asset.id} className="group relative">
                <img
                  src={asset.src}
                  alt={asset.name}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("application/x-asset-id", asset.id);
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onDoubleClick={() => onAdd(asset)}
                  className="aspect-square w-full cursor-grab rounded-sm border border-border object-cover active:cursor-grabbing"
                />
                <button
                  type="button"
                  aria-label={`Remove ${asset.name}`}
                  onClick={() => onRemove(asset.id)}
                  className="absolute top-1 right-1 rounded-sm bg-background/85 p-1 text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
