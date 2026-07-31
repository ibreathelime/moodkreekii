import { Download, Layers, Save } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  boardName: string;
  userName: string;
  userRole: string;
  onSave: () => void;
  onExport: () => void;
  exporting: boolean;
};

export function TopBar({ boardName, userName, userRole, onSave, onExport, exporting }: Props) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border bg-card px-4 py-3 sm:flex sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-sm bg-primary text-primary-foreground">
          <Layers className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h1 className="truncate font-display text-sm font-medium">{boardName || "Untitled"}</h1>
          <p className="truncate text-xs text-muted-foreground">
            {userName}
            {userRole ? ` · ${userRole}` : ""}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button variant="outline" size="sm" onClick={onSave}>
          <Save className="h-4 w-4" />
          Save Board
        </Button>
        <Button size="sm" onClick={onExport} disabled={exporting}>
          <Download className="h-4 w-4" />
          {exporting ? "Exporting…" : "Export as Image"}
        </Button>
      </div>
    </header>
  );
}
