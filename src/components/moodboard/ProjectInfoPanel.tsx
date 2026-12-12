import { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CanvasItem, ProjectInfo } from "@/lib/moodboard";
import {
  BOARD_FONTS,
  BOARD_SIZES,
  INFO_PLACEMENTS,
  NOTES_DISPLAYS,
  NOTE_CATEGORIES,
  fontById,
  sizeById,
  type BoardSettings,
  type InfoPlacement,
} from "@/lib/board-presets";

type Props = {
  info: ProjectInfo;
  onChange: (patch: Partial<ProjectInfo>) => void;
  settings: BoardSettings;
  onSettingsChange: (patch: Partial<BoardSettings>) => void;
  selectedItem: CanvasItem | null;
  onItemChange: (id: string, patch: Partial<CanvasItem>) => void;
  readOnly?: boolean;
};

function PlacementGlyph({ placement }: { placement: InfoPlacement }) {
  const bar = "absolute bg-primary/70";
  return (
    <span className="relative block h-8 w-11 overflow-hidden rounded-[3px] border border-border bg-muted">
      {placement === "top" && <span className={`${bar} inset-x-0 top-0 h-2.5`} />}
      {placement === "bottom" && <span className={`${bar} inset-x-0 bottom-0 h-2.5`} />}
      {placement === "left" && <span className={`${bar} inset-y-0 left-0 w-3`} />}
      {placement === "right" && <span className={`${bar} inset-y-0 right-0 w-3`} />}
      {placement === "free" && (
        <span className={`${bar} bottom-1.5 left-1.5 h-3 w-5 rounded-[2px]`} />
      )}
    </span>
  );
}

export function ProjectInfoPanel({
  info,
  onChange,
  settings,
  onSettingsChange,
  selectedItem,
  onItemChange,
  readOnly = false,
}: Props) {
  const size = sizeById(settings.sizeId);
  const font = fontById(settings.fontId);
  const [tab, setTab] = useState("info");

  useEffect(() => {
    if (selectedItem?.id) setTab("note");
  }, [selectedItem?.id]);

  return (
    <aside className="flex h-full min-h-0 w-full shrink-0 flex-col border-l border-border bg-card md:w-80">
      <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col gap-0">
        <TabsList className="grid h-11 w-full shrink-0 grid-cols-3 rounded-none border-b border-border bg-secondary p-0 md:h-9">
          <TabsTrigger value="info" className="h-full rounded-none text-xs">
            Project
          </TabsTrigger>
          <TabsTrigger value="note" className="h-full rounded-none text-xs">
            Why
          </TabsTrigger>
          <TabsTrigger value="template" className="h-full rounded-none text-xs">
            Template
          </TabsTrigger>
        </TabsList>

        <TabsContent value="note" className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {!selectedItem ? (
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Select an image on the board to write why it's there — photography, theme, art
              direction, lighting, outfit, and so on.
            </p>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <img
                  src={selectedItem.src}
                  alt={selectedItem.name}
                  className="h-14 w-14 shrink-0 rounded-md border border-border object-cover"
                />
                <p className="min-w-0 truncate text-xs font-medium">{selectedItem.name}</p>
              </div>

              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={selectedItem.noteCategory || "none"}
                  disabled={readOnly}
                  onValueChange={(v) =>
                    onItemChange(selectedItem.id, { noteCategory: v === "none" ? "" : v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pick a category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No category</SelectItem>
                    {NOTE_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="mb-note">Why I added this</Label>
                <Textarea
                  id="mb-note"
                  rows={6}
                  wrap="soft"
                  placeholder="Soft window light, warm shadows — this is the mood for the opening frames."
                  value={selectedItem.note ?? ""}
                  disabled={readOnly}
                  onChange={(e) => onItemChange(selectedItem.id, { note: e.target.value })}
                />
              </div>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Notes are saved with the board. Choose how they appear in the Template tab — hidden,
                as captions, or as a numbered legend.
              </p>
            </>
          )}
        </TabsContent>

        <TabsContent value="info" className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <div className="space-y-2">
            <Label htmlFor="mb-name">Moodboard name</Label>
            <Input
              id="mb-name"
              value={info.name}
              disabled={readOnly}
              onChange={(e) => onChange({ name: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="mb-desc">Project description</Label>
            <Textarea
              id="mb-desc"
              rows={4}
              value={info.description}
              disabled={readOnly}
              onChange={(e) => onChange({ description: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="mb-collab">Collaborators</Label>
            <Textarea
              id="mb-collab"
              rows={3}
              placeholder="Ada Lovelace, Ray Eames"
              value={info.collaborators}
              disabled={readOnly}
              onChange={(e) => onChange({ collaborators: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="mb-user">Current user name</Label>
            <Input
              id="mb-user"
              value={info.userName}
              disabled={readOnly}
              onChange={(e) => onChange({ userName: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="mb-role">Current user role</Label>
            <Input
              id="mb-role"
              value={info.userRole}
              disabled={readOnly}
              onChange={(e) => onChange({ userRole: e.target.value })}
            />
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Everything here renders live on the board — switch to Template to move it, resize the
            board or change the typeface.
          </p>
        </TabsContent>

        <TabsContent value="template" className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
          <div className="space-y-2">
            <Label>Board size</Label>
            <Select
              value={settings.sizeId}
              disabled={readOnly}
              onValueChange={(v) => onSettingsChange({ sizeId: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BOARD_SIZES.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              {size.width} × {size.height} px · {size.orientation}
            </p>
          </div>

          <div className="space-y-2">
            <Label>Typeface</Label>
            <Select
              value={settings.fontId}
              disabled={readOnly}
              onValueChange={(v) => onSettingsChange({ fontId: v })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BOARD_FONTS.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    <span style={{ fontFamily: f.stack }}>{f.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Project info placement</Label>
            <div className="grid grid-cols-3 gap-2">
              {INFO_PLACEMENTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={readOnly}
                  onClick={() => onSettingsChange({ infoPlacement: p.id })}
                  className={`nb-press flex flex-col items-center gap-1.5 rounded-md border p-2 text-[10px] font-medium ${
                    settings.infoPlacement === p.id
                      ? "border-primary bg-secondary"
                      : "border-border bg-card hover:bg-muted"
                  }`}
                >
                  <PlacementGlyph placement={p.id} />
                  {p.label}
                </button>
              ))}
            </div>
            {settings.infoPlacement === "free" && (
              <p className="text-[11px] text-muted-foreground">
                Drag the floating card directly on the board to position it.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Image notes</Label>
            <div className="grid gap-2">
              {NOTES_DISPLAYS.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  disabled={readOnly}
                  onClick={() => onSettingsChange({ notesDisplay: n.id })}
                  className={`nb-press rounded-md border p-2 text-left text-[11px] ${
                    settings.notesDisplay === n.id
                      ? "border-primary bg-secondary"
                      : "border-border bg-card hover:bg-muted"
                  }`}
                >
                  <span className="font-medium">{n.label}</span>
                  <span className="block text-[10px] text-muted-foreground">{n.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Preview</Label>
            <div
              className="rounded-md border border-border bg-card p-3"
              style={{ fontFamily: font.stack }}
            >
              <p className="truncate text-base font-semibold leading-tight">
                {info.name || "Untitled Moodboard"}
              </p>
              <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                {info.description || "Project description appears here."}
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </aside>
  );
}
