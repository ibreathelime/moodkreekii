import { ArrowLeft, Download, Layers, Save, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

type Props = {
  boardName: string;
  userName: string;
  userRole: string;
  onSave: () => void;
  onExport: () => void;
  onAutoLayout: () => void;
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
  exporting,
  saving = false,
}: Props) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b-4 border-foreground bg-card px-4 py-3 sm:flex sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          to="/dashboard"
          aria-label="Back to dashboard"
          className="nb-shadow-sm nb-press grid h-9 w-9 shrink-0 place-items-center border-4 border-foreground bg-primary text-foreground hover:bg-secondary"
        >
          <span className="relative grid place-items-center">
            <Layers className="h-4 w-4" />
          </span>
        </Link>
        <div className="min-w-0">
          <h1 className="truncate font-display text-sm font-black uppercase">
            {boardName || "Untitled"}
          </h1>
          <p className="nb-label truncate text-[10px] font-black">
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
