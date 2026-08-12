import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type ExportFormat = "png" | "jpeg" | "webp" | "pdf";

export type ExportOptions = {
  format: ExportFormat;
  /** render multiplier — 1x screen, 2x retina, 3x print */
  scale: number;
  /** lossy quality for jpeg/webp */
  quality: number;
  scope: "current" | "all";
};

const FORMATS: { id: ExportFormat; label: string; hint: string }[] = [
  { id: "png", label: "PNG", hint: "Lossless, transparent-safe" },
  { id: "jpeg", label: "JPG", hint: "Smaller file, lossy" },
  { id: "webp", label: "WebP", hint: "Smallest modern format" },
  { id: "pdf", label: "PDF", hint: "Print-ready, multi-page" },
];

const SCALES = [
  { value: "1", label: "Standard — 1x" },
  { value: "2", label: "High — 2x" },
  { value: "3", label: "Print — 3x" },
];

type Props = {
  pageCount: number;
  exporting: boolean;
  onExport: (options: ExportOptions) => void;
};

export function ExportDialog({ pageCount, exporting, onExport }: Props) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ExportFormat>("png");
  const [scale, setScale] = useState("2");
  const [quality, setQuality] = useState("0.92");
  const [scope, setScope] = useState<"current" | "all">("current");

  const lossy = format === "jpeg" || format === "webp";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={exporting}>
          <Download className="h-4 w-4" />
          {exporting ? "Exporting…" : "Export"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export board</DialogTitle>
          <DialogDescription>
            Choose the file type and rendering quality before downloading.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs">Format</Label>
            <div className="grid grid-cols-2 gap-2">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormat(f.id)}
                  aria-pressed={format === f.id}
                  className={`nb-press rounded-md border p-3 text-left transition ${
                    format === f.id
                      ? "border-primary bg-primary/10"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <span className="block text-sm font-semibold">{f.label}</span>
                  <span className="block text-[11px] text-muted-foreground">{f.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Resolution</Label>
            <Select value={scale} onValueChange={setScale}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SCALES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {lossy && (
            <div className="space-y-2">
              <Label className="text-xs">Compression</Label>
              <Select value={quality} onValueChange={setQuality}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Maximum quality</SelectItem>
                  <SelectItem value="0.92">Balanced</SelectItem>
                  <SelectItem value="0.75">Small file</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {pageCount > 1 && (
            <div className="space-y-2">
              <Label className="text-xs">Pages</Label>
              <Select value={scope} onValueChange={(v) => setScope(v as "current" | "all")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="current">Current page only</SelectItem>
                  <SelectItem value="all">All {pageCount} pages</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            onClick={() => {
              setOpen(false);
              onExport({
                format,
                scale: Number(scale),
                quality: Number(quality),
                scope: pageCount > 1 ? scope : "current",
              });
            }}
            disabled={exporting}
          >
            <Download className="h-4 w-4" />
            Download
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
