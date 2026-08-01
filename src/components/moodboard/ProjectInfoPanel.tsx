import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProjectInfo } from "@/lib/moodboard";

type Props = {
  info: ProjectInfo;
  onChange: (patch: Partial<ProjectInfo>) => void;
};

export function ProjectInfoPanel({ info, onChange }: Props) {
  return (
    <aside className="flex w-72 shrink-0 flex-col border-l-4 border-foreground bg-card">
      <div className="border-b-4 border-foreground bg-secondary px-4 py-3">
        <h2 className="font-display text-xs font-black tracking-[0.14em] text-foreground uppercase">
          Project info
        </h2>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="space-y-2">
          <Label htmlFor="mb-name">Moodboard name</Label>
          <Input
            id="mb-name"
            value={info.name}
            onChange={(e) => onChange({ name: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="mb-desc">Project description</Label>
          <Textarea
            id="mb-desc"
            rows={4}
            value={info.description}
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
            onChange={(e) => onChange({ collaborators: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="mb-user">Current user name</Label>
          <Input
            id="mb-user"
            value={info.userName}
            onChange={(e) => onChange({ userName: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="mb-role">Current user role</Label>
          <Input
            id="mb-role"
            value={info.userRole}
            onChange={(e) => onChange({ userRole: e.target.value })}
          />
        </div>
      </div>
    </aside>
  );
}
