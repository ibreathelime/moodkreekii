import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/Wordmark";
import { useSession } from "@/hooks/useSession";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Moodkreek — Visual Moodboards for Creative Teams" },
      {
        name: "description",
        content:
          "Create, save and revisit moodboards. Upload images, arrange them freely on a canvas, and export a high-quality PNG.",
      },
      { property: "og:title", content: "Moodkreek — Visual Moodboards for Creative Teams" },
      {
        property: "og:description",
        content:
          "Create, save and revisit moodboards. Upload images, arrange them freely on a canvas, and export a high-quality PNG.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const { session, loading } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && session) navigate({ to: "/dashboard", replace: true });
  }, [loading, session, navigate]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16 text-center font-sans text-foreground">
      <Wordmark className="mb-8 text-3xl sm:text-4xl" />
      <p className="nb-label mb-6 rounded-full border border-border bg-secondary px-3 py-1 text-[11px] font-semibold">
        Visual boards for creative teams
      </p>
      <h1 className="max-w-3xl font-display text-4xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
        Moodboards that stay exactly where you left them.
      </h1>
      <p className="mt-6 max-w-xl text-sm leading-relaxed font-medium">
        Upload images, drag them onto an open canvas, resize and layer freely — then save the board
        to your account and pick it up again from any device.
      </p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <Button asChild size="lg">
          <Link to="/auth">
            Get started
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link to="/auth" search={{ mode: "signin" }}>
            Sign in
          </Link>
        </Button>
      </div>
      <footer className="mt-16 flex items-center gap-4 text-xs text-muted-foreground">
        <Link to="/privacy" className="hover:text-foreground">
          Privacy Policy
        </Link>
        <span aria-hidden>·</span>
        <Link to="/terms" className="hover:text-foreground">
          Terms of Service
        </Link>
      </footer>
    </main>
  );
}
