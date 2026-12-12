import { useCallback, useEffect, useState } from "react";
import { Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

type Collaborator = {
  id: string;
  email: string;
  role: "viewer" | "editor";
};

export function BoardShareDialog({ boardId, className }: { boardId: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"viewer" | "editor">("viewer");
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [busy, setBusy] = useState(false);

  const loadCollaborators = useCallback(async () => {
    const { data, error } = await supabase
      .from("board_collaborators")
      .select("id, email, role")
      .eq("board_id", boardId)
      .order("created_at");
    if (error) {
      toast.error("Could not load board access");
      return;
    }
    setCollaborators((data ?? []) as Collaborator[]);
  }, [boardId]);

  useEffect(() => {
    if (open) void loadCollaborators();
  }, [open, loadCollaborators]);

  const invite = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;
    setBusy(true);
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) throw new Error("Sign in to share this board.");
      if (normalizedEmail === data.user.email?.toLowerCase()) {
        throw new Error("You already own this board.");
      }
      const { error } = await supabase.from("board_collaborators").insert({
        board_id: boardId,
        email: normalizedEmail,
        role,
        invited_by: data.user.id,
      });
      if (error) throw error;
      setEmail("");
      await loadCollaborators();
      toast.success(`${role === "viewer" ? "Viewer" : "Editor"} added`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not invite this person");
    } finally {
      setBusy(false);
    }
  };

  const updateRole = async (id: string, nextRole: "viewer" | "editor") => {
    const { error } = await supabase
      .from("board_collaborators")
      .update({ role: nextRole })
      .eq("id", id);
    if (error) {
      toast.error("Could not update access");
      return;
    }
    setCollaborators((current) =>
      current.map((collaborator) =>
        collaborator.id === id ? { ...collaborator, role: nextRole } : collaborator,
      ),
    );
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("board_collaborators").delete().eq("id", id);
    if (error) {
      toast.error("Could not remove access");
      return;
    }
    setCollaborators((current) => current.filter((collaborator) => collaborator.id !== id));
    toast.success("Board access removed");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className={`shrink-0 ${className ?? ""}`}>
          <Share2 className="h-4 w-4" />
          Share
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Share this board</DialogTitle>
          <DialogDescription>
            Add someone by email. No email is sent; they can sign in or create an account with that
            email to access this board.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={invite}>
          <div className="space-y-2">
            <Label htmlFor="collaborator-email">Email address</Label>
            <Input
              id="collaborator-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="collaborator-role">Access level</Label>
            <Select
              value={role}
              onValueChange={(value) => {
                if (value === "viewer" || value === "editor") setRole(value);
              }}
            >
              <SelectTrigger id="collaborator-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="viewer">Viewer — can view only</SelectItem>
                <SelectItem value="editor">Full access — can edit and save</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Adding…" : "Add collaborator"}
          </Button>
        </form>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold">People with access</h3>
          {collaborators.length === 0 ? (
            <p className="text-sm text-muted-foreground">No collaborators yet.</p>
          ) : (
            <ul className="max-h-52 space-y-2 overflow-y-auto">
              {collaborators.map((collaborator) => (
                <li
                  key={collaborator.id}
                  className="flex items-center gap-2 rounded-md border border-border p-2"
                >
                  <span className="min-w-0 flex-1 truncate text-sm">{collaborator.email}</span>
                  <Select
                    value={collaborator.role}
                    onValueChange={(value) => {
                      if (value === "viewer" || value === "editor") {
                        void updateRole(collaborator.id, value);
                      }
                    }}
                  >
                    <SelectTrigger className="w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="viewer">Viewer</SelectItem>
                      <SelectItem value="editor">Editor</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${collaborator.email}`}
                    onClick={() => void remove(collaborator.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
