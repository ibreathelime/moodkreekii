import {
  ArrowLeft,
  Download,
  LayoutGrid,
  Layers,
  Redo2,
  Save,
  Sparkles,
  Undo2,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const GRID_PRESETS = [
  { cols: 2, rows: 2 },
  { cols: 2, rows: 4 },
  { cols: 3, rows: 3 },
  { cols: 3, rows: 4 },
  { cols: 4, rows: 2 },
  { cols: 4, rows: 3 },
  { cols: 4, rows: 4 },
] as const;

type Props = {
  boardName: string;
  userName: string;
  userRole: string;
  onSave: () => void;
  onExport: () => void;
  onAutoLayout: () => void;
  onGridLayout: (cols: number, rows: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  exporting: boolean;
  saving?: boolean;
};


export function TopBar({
  boardName,
  userName,
  userRole,
  onSave,
  onExport,
  onAutoLayout,
  onGridLayout,

  onUndo,
  onRedo,
  canUndo,
  canRedo,
  exporting,
  saving = false,
}: Props) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-foreground bg-card px-4 py-3 sm:flex sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          to="/dashboard"
          aria-label="Back to dashboard"
          className="nb-shadow-sm nb-press grid h-9 w-9 shrink-0 place-items-center border border-foreground bg-primary text-foreground hover:bg-secondary"
        >
          <span className="relative grid place-items-center">
            <Layers className="h-4 w-4" />
          </span>
        </Link>
        <div className="min-w-0">
          <h1 className="truncate font-display text-sm font-semibold">
            {boardName || "Untitled"}
          </h1>
          <p className="nb-label truncate text-[10px] font-semibold">
            {userName}
            {userRole ? ` · ${userRole}` : ""}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Boards
          </Link>
        </Button>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            onClick={onUndo}
            disabled={!canUndo}
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            onClick={onRedo}
            disabled={!canRedo}
          >
            <Redo2 className="h-4 w-4" />
          </Button>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <LayoutGrid className="h-4 w-4" />
              Grid
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[9rem]">
            {GRID_PRESETS.map((p) => (
              <DropdownMenuItem
                key={`${p.cols}x${p.rows}`}
                onSelect={() => onGridLayout(p.cols, p.rows)}
              >
                {p.cols} × {p.rows}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="secondary" size="sm" onClick={onAutoLayout}>
          <Sparkles className="h-4 w-4" />
          AI Auto Layout
        </Button>

        <Button variant="outline" size="sm" onClick={onSave} disabled={saving}>

          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Save Board"}
        </Button>
        <Button size="sm" onClick={onExport} disabled={exporting}>
          <Download className="h-4 w-4" />
          {exporting ? "Exporting…" : "Export as Image"}
        </Button>
      </div>
    </header>
  );
}
