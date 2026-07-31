import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowRight, Layers } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/useSession";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Moodcreek — Visual Moodboards for Creative Teams" },
      {
        name: "description",
        content:
          "Create, save and revisit moodboards. Upload images, arrange them freely on a canvas, and export a high-quality PNG.",
      },
      { property: "og:title", content: "Moodcreek — Visual Moodboards for Creative Teams" },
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
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center font-sans text-foreground">
      <span className="mb-6 grid h-12 w-12 place-items-center rounded-sm bg-primary text-primary-foreground">
        <Layers className="h-6 w-6" />
      </span>
      <h1 className="max-w-2xl font-display text-4xl leading-tight font-medium sm:text-5xl">
        Moodboards that stay exactly where you left them.
      </h1>
      <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Upload images, drag them onto an open canvas, resize and layer freely — then save the board
        to your account and pick it up again from any device.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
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
    </main>
  );
}
