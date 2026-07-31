import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Layers, LogOut, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { signPaths, type MoodboardRow } from "@/lib/moodboard";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Your Moodboards — Moodcreek" },
      {
        name: "description",
        content: "Every moodboard you've saved, with thumbnails, roles and descriptions.",
      },
      { property: "og:title", content: "Your Moodboards — Moodcreek" },
      {
        property: "og:description",
        content: "Every moodboard you've saved, with thumbnails, roles and descriptions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const [boards, setBoards] = useState<MoodboardRow[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("moodboards")
        .select("*")
        .order("updated_at", { ascending: false });
      if (cancelled) return;
      if (error) {
        toast.error("Could not load your moodboards");
      } else {
        const rows = (data ?? []) as unknown as MoodboardRow[];
        setBoards(rows);
        const urls = await signPaths(
          rows.map((r) => r.thumbnail_url).filter((p): p is string => Boolean(p)),
        );
        if (!cancelled) setThumbs(urls);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("moodboards").delete().eq("id", id);
    if (error) {
      toast.error("Could not delete that board");
      return;
    }
    setBoards((prev) => prev.filter((b) => b.id !== id));
    toast.success("Moodboard deleted");
  };

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="grid h-8 w-8 place-items-center rounded-sm bg-primary text-primary-foreground">
            <Layers className="h-4 w-4" />
          </span>
          <span className="font-display text-sm font-medium">Moodcreek</span>
        </div>
        <Button variant="ghost" size="sm" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-medium">Your moodboards</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Open a board to keep working — everything is restored exactly as you left it.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            to="/board/$boardId"
            params={{ boardId: "new" }}
            className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-sm border-2 border-dashed border-border bg-card text-muted-foreground transition hover:border-primary hover:text-primary"
          >
            <Plus className="h-8 w-8" />
            <span className="font-display text-base font-medium">Create New Moodboard</span>
          </Link>

          {loading
            ? Array.from({ length: 2 }).map((_, i) => (
                <div
                  key={i}
                  className="min-h-[220px] animate-pulse rounded-sm border border-border bg-muted/40"
                />
              ))
            : boards.map((board) => (
                <div
                  key={board.id}
                  className="group relative overflow-hidden rounded-sm border border-border bg-card"
                >
                  <Link to="/board/$boardId" params={{ boardId: board.id }} className="block">
                    <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                      {board.thumbnail_url && thumbs[board.thumbnail_url] ? (
                        <img
                          src={thumbs[board.thumbnail_url]}
                          alt={`${board.name} thumbnail`}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="grid h-full w-full place-items-center text-xs text-muted-foreground">
                          No preview yet
                        </div>
                      )}
                    </div>
                    <div className="space-y-1 p-4">
                      <h2 className="truncate font-display text-base font-medium">{board.name}</h2>
                      <p className="text-xs tracking-wide text-muted-foreground uppercase">
                        {board.user_role || "No role set"}
                      </p>
                      <p className="line-clamp-2 pt-1 text-sm leading-relaxed text-muted-foreground">
                        {board.description || "No description yet."}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    aria-label={`Delete ${board.name}`}
                    onClick={() => handleDelete(board.id)}
                    className="absolute top-2 right-2 rounded-sm bg-background/90 p-1.5 text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
        </div>

        {!loading && boards.length === 0 && (
          <p className="mt-8 text-sm text-muted-foreground">
            No boards yet — create your first one above.
          </p>
        )}
      </main>
    </div>
  );
}
