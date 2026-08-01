import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Layers } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";

type Mode = "signin" | "signup";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode: Mode | undefined } => ({
    mode: search.mode === "signin" ? "signin" : search.mode === "signup" ? "signup" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — Moodcreek" },
      {
        name: "description",
        content: "Sign in or create a Moodcreek account to save and revisit your moodboards.",
      },
      { property: "og:title", content: "Sign in — Moodcreek" },
      {
        property: "og:description",
        content: "Sign in or create a Moodcreek account to save and revisit your moodboards.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode: initialMode } = Route.useSearch();
  const [mode, setMode] = useState<Mode>(initialMode ?? "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const { session, loading } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && session) navigate({ to: "/dashboard", replace: true });
  }, [loading, session, navigate]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) {
          setCheckEmail(true);
          toast.success("Account created — check your email to confirm.");
          return;
        }
        toast.success("Welcome to Moodcreek");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Signed in");
      }
      navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12 font-sans text-foreground">
      <div className="nb-shadow-lg w-full max-w-md border-4 border-foreground bg-card p-6 sm:p-8">
        <Link to="/" className="mb-8 flex items-center gap-3">
          <span className="nb-shadow-sm grid h-10 w-10 place-items-center border-4 border-foreground bg-primary text-foreground">
            <Layers className="h-4 w-4" />
          </span>
          <span className="font-display text-sm font-black tracking-[0.1em] uppercase">
            Moodcreek
          </span>
        </Link>

        <h1 className="font-display text-3xl leading-tight font-black uppercase">
          {mode === "signup" ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-3 text-sm font-medium">
          {mode === "signup"
            ? "Save your moodboards and open them from anywhere."
            : "Sign in to open your saved moodboards."}
        </p>

        {checkEmail ? (
          <div className="nb-shadow-sm mt-8 border-4 border-foreground bg-secondary p-5 text-sm leading-relaxed font-medium">
            We sent a confirmation link to <span className="font-black">{email}</span>. Click it,
            then come back and sign in.
          </div>
        ) : (
          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? "Please wait…" : mode === "signup" ? "Sign up" : "Sign in"}
            </Button>
          </form>
        )}

        <p className="mt-6 text-sm font-medium">
          {mode === "signup" ? "Already have an account?" : "New here?"}{" "}
          <button
            type="button"
            className="font-black text-foreground underline decoration-4 underline-offset-4"
            onClick={() => {
              setCheckEmail(false);
              setMode(mode === "signup" ? "signin" : "signup");
            }}
          >
            {mode === "signup" ? "Sign in" : "Create an account"}
          </button>
        </p>
      </div>
    </main>
  );
}
