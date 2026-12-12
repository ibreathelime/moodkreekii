import {
  ArrowLeft,
  LayoutGrid,
  Redo2,
  RectangleHorizontal,
  RectangleVertical,
  Save,
  Square,
  Undo2,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AccentPicker, ThemeToggle } from "@/components/ThemeToggle";
import { Wordmark } from "@/components/Wordmark";
import { ExportDialog, type ExportOptions } from "./ExportDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LAYOUT_STRUCTURES, type LayoutStructure, type Orientation } from "@/lib/board-presets";
import { BoardShareDialog } from "./BoardShareDialog";

type Props = {
  boardName: string;
  userName: string;
  userRole: string;
  onSave: () => void;
  onExport: (options: ExportOptions) => void;
  pageCount: number;
  onLayout: (structure: LayoutStructure) => void;
  orientation: Orientation;
  onOrientationChange: (orientation: Orientation) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  exporting: boolean;
  saving?: boolean;
  boardId: string;
  canShare: boolean;
  readOnly: boolean;
};

export function TopBar({
  boardName,
  userName,
  userRole,
  onSave,
  onExport,
  onLayout,
  orientation,
  onOrientationChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  exporting,
  saving = false,
  pageCount,
  boardId,
  canShare,
  readOnly,
}: Props) {
  return (
    <header className="flex flex-col gap-2 border-b border-border bg-card px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4 sm:py-3">
      {/* row 1 — identity + primary actions */}
      <div className="flex min-w-0 items-center gap-3">
        <Link
          to="/dashboard"
          aria-label="Back to dashboard"
          className="nb-shadow-sm nb-press grid h-10 w-10 shrink-0 place-items-center rounded-md border border-border bg-secondary text-foreground hover:bg-muted sm:h-9 sm:w-9"
        >
          <Wordmark compact className="text-base" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-sm font-semibold">{boardName || "Untitled"}</h1>
          <p className="nb-label truncate text-[10px] font-semibold">
            {userName}
            {readOnly ? " · Viewer" : userRole ? ` · ${userRole}` : ""}
          </p>
        </div>

        {/* primary actions stay on the identity row on mobile */}
        <div className="flex shrink-0 items-center gap-2 sm:hidden">
          {!readOnly && (
            <Button
              variant="outline"
              size="sm"
              className="h-11 md:h-8"
              onClick={onSave}
              disabled={saving}
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving…" : "Save"}
            </Button>
          )}
          <ExportDialog pageCount={pageCount} exporting={exporting} onExport={onExport} />
        </div>
      </div>

      {/* row 2 on mobile — secondary tools, horizontally scrollable */}
      <div className="-mx-1 flex shrink-0 items-center gap-2 overflow-x-auto px-1 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Boards
          </Link>
        </Button>
        <ThemeToggle className="h-11 w-11 shrink-0 md:h-8 md:w-8" />
        <AccentPicker className="h-11 w-11 shrink-0 md:h-8 md:w-8" />
        {canShare && boardId !== "new" && (
          <BoardShareDialog boardId={boardId} className="h-11 md:h-8" />
        )}
        {!readOnly && (
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11 md:h-8 md:w-8"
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
              className="h-11 w-11 md:h-8 md:w-8"
              aria-label="Redo"
              title="Redo (Ctrl+Shift+Z)"
              onClick={onRedo}
              disabled={!canRedo}
            >
              <Redo2 className="h-4 w-4" />
            </Button>
          </div>
        )}
        {!readOnly && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="sm" className="h-11 shrink-0 md:h-8">
                <LayoutGrid className="h-4 w-4" />
                Layout
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[15rem]">
              <DropdownMenuLabel className="text-[10px] uppercase tracking-widest text-muted-foreground">
                Composition
              </DropdownMenuLabel>
              {LAYOUT_STRUCTURES.filter((l) => !l.id.startsWith("grid-")).map((l) => (
                <DropdownMenuItem key={l.id} onSelect={() => onLayout(l.id)}>
                  <span className="flex flex-col">
                    <span>{l.label}</span>
                    {l.hint && <span className="text-[10px] text-muted-foreground">{l.hint}</span>}
                  </span>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[10px] uppercase tracking-widest text-muted-foreground">
                Grids
              </DropdownMenuLabel>
              {LAYOUT_STRUCTURES.filter((l) => l.id.startsWith("grid-")).map((l) => (
                <DropdownMenuItem key={l.id} onSelect={() => onLayout(l.id)}>
                  {l.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {!readOnly && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-11 shrink-0 capitalize md:h-8"
                aria-label={`Board orientation: ${orientation}`}
              >
                {orientation === "landscape" ? (
                  <RectangleHorizontal className="h-4 w-4" />
                ) : orientation === "portrait" ? (
                  <RectangleVertical className="h-4 w-4" />
                ) : (
                  <Square className="h-4 w-4" />
                )}
                {orientation}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-40">
              <DropdownMenuLabel>Board orientation</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={orientation}
                onValueChange={(value) => {
                  if (value === "landscape" || value === "portrait" || value === "square") {
                    onOrientationChange(value);
                  }
                }}
              >
                <DropdownMenuRadioItem value="landscape">Landscape</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="portrait">Portrait</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="square">Square</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {!readOnly && (
          <Button
            variant="outline"
            size="sm"
            className="hidden sm:inline-flex"
            onClick={onSave}
            disabled={saving}
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving…" : "Save Board"}
          </Button>
        )}
        <span className="hidden sm:inline-flex">
          <ExportDialog pageCount={pageCount} exporting={exporting} onExport={onExport} />
        </span>
      </div>
    </header>
  );
}
