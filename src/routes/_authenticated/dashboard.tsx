import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AccentPicker, ThemeToggle } from "@/components/ThemeToggle";
import { SettingsDialog } from "@/components/SettingsDialog";
import { Wordmark } from "@/components/Wordmark";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/integrations/supabase/client";
import { signPaths, type MoodboardRow } from "@/lib/moodboard";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Your Moodboards — Moodkreek" },
      {
        name: "description",
        content: "Every moodboard you've saved, with thumbnails, roles and descriptions.",
      },
      { property: "og:title", content: "Your Moodboards — Moodkreek" },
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
  const { user } = useSession();

  const firstName = String(
    user?.user_metadata.first_name ??
      user?.user_metadata.given_name ??
      user?.user_metadata.full_name?.split(" ")[0] ??
      user?.user_metadata.name?.split(" ")[0] ??
      user?.email?.split("@")[0] ??
      "there",
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("moodboards")
        .select("id, user_id, name, description, user_role, thumbnail_url, updated_at")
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
        <Wordmark className="text-lg" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <AccentPicker />
          {user && <SettingsDialog user={user} />}
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl leading-none font-semibold">Hey, {firstName}</h1>
            <p className="mt-3 max-w-xl text-sm font-medium">
              Your moodboards are ready when you are. Everything is restored exactly as you left it.
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            to="/board/$boardId"
            params={{ boardId: "new" }}
            className="nb-shadow nb-press flex min-h-[240px] flex-col items-center justify-center gap-3 border border-border bg-primary text-foreground hover:bg-secondary"
          >
            <Plus className="h-10 w-10" strokeWidth={3} />
            <span className="font-display text-sm font-semibold tracking-normal">
              Create New Moodboard
            </span>
          </Link>

          {loading
            ? Array.from({ length: 2 }).map((_, i) => (
                <div
                  key={i}
                  className="nb-shadow min-h-[240px] animate-pulse border border-border bg-muted"
                />
              ))
            : boards.map((board) => (
                <div
                  key={board.id}
                  className="nb-shadow group relative border border-border bg-card"
                >
                  <Link to="/board/$boardId" params={{ boardId: board.id }} className="block">
                    <div className="aspect-[4/3] w-full overflow-hidden border-b border-border bg-muted">
                      {board.thumbnail_url && thumbs[board.thumbnail_url] ? (
                        <img
                          src={thumbs[board.thumbnail_url]}
                          alt={`${board.name} thumbnail`}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="nb-label grid h-full w-full place-items-center text-[11px] font-semibold">
                          No preview yet
                        </div>
                      )}
                    </div>
                    <div className="space-y-2 p-4">
                      <h2 className="truncate font-display text-base font-semibold">
                        {board.name}
                      </h2>
                      <span className="nb-label inline-block border border-border bg-secondary px-2 py-0.5 text-[10px] font-semibold">
                        {board.user_role || "No role set"}
                      </span>
                      {board.user_id !== user?.id && (
                        <span className="ml-2 inline-block border border-border px-2 py-0.5 text-[10px] font-semibold">
                          Shared with you
                        </span>
                      )}
                      <p className="line-clamp-2 pt-1 text-sm leading-relaxed font-medium">
                        {board.description || "No description yet."}
                      </p>
                    </div>
                  </Link>
                  {board.user_id === user?.id && (
                    <button
                      type="button"
                      aria-label={`Delete ${board.name}`}
                      onClick={() => handleDelete(board.id)}
                      className="absolute top-2 right-2 border border-border bg-card p-1.5 opacity-0 transition group-hover:opacity-100 hover:bg-destructive hover:text-destructive-foreground"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
        </div>

        {!loading && boards.length === 0 && (
          <p className="mt-8 text-sm font-medium">No boards yet — create your first one above.</p>
        )}
      </main>
    </div>
  );
}
