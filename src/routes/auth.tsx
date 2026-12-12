import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Mail } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/useSession";
import { Wordmark } from "@/components/Wordmark";

type Mode = "signin" | "signup" | "recovery" | "reset";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: Mode } =>
    search.mode === "signin" ||
    search.mode === "signup" ||
    search.mode === "recovery" ||
    search.mode === "reset"
      ? { mode: search.mode }
      : {},
  head: () => ({
    meta: [
      { title: "Sign in — Moodkreek" },
      {
        name: "description",
        content: "Sign in or create a Moodkreek account to save and revisit your moodboards.",
      },
      { property: "og:title", content: "Sign in — Moodkreek" },
      {
        property: "og:description",
        content: "Sign in or create a Moodkreek account to save and revisit your moodboards.",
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
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [emailNotice, setEmailNotice] = useState<"confirmation" | "recovery">("confirmation");
  const { session, loading } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && session && mode !== "reset") navigate({ to: "/dashboard", replace: true });
  }, [loading, session, navigate, mode]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === "recovery") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth?mode=reset`,
        });
        if (error) throw error;
        setEmailNotice("recovery");
        setCheckEmail(true);
        toast.success("If an account exists for that email, a reset link is on its way.");
        return;
      }

      if (mode === "reset") {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        toast.success("Password updated");
        navigate({ to: "/dashboard", replace: true });
        return;
      }

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { first_name: firstName.trim(), last_name: lastName.trim() },
          },
        });
        if (error) throw error;
        if (data.user && data.user.identities?.length === 0) {
          throw new Error("Sorry, that email has already been used.");
        }
        if (!data.session) {
          setCheckEmail(true);
          setEmailNotice("confirmation");
          toast.success("Account created — check your email to confirm.");
          return;
        }
        toast.success("Welcome to Moodkreek");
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

  const handleGoogleSignIn = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) {
      toast.error(error.message);
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12 font-sans text-foreground">
      <div className="nb-shadow-lg w-full max-w-md border border-border bg-card p-6 sm:p-8">
        <Link to="/" className="mb-8 inline-flex">
          <Wordmark className="text-xl" />
        </Link>

        <h1 className="font-display text-3xl leading-tight font-semibold">
          {mode === "signup"
            ? "Create your account"
            : mode === "recovery"
              ? "Reset your password"
              : mode === "reset"
                ? "Choose a new password"
                : "Welcome back"}
        </h1>
        <p className="mt-3 text-sm font-medium">
          {mode === "signup"
            ? "Save your moodboards and open them from anywhere."
            : mode === "recovery"
              ? "Enter your account email and we’ll send a password reset link."
              : mode === "reset"
                ? "Choose a new password for your account."
                : "Sign in to open your saved moodboards."}
        </p>

        {checkEmail ? (
          <div className="nb-shadow-sm mt-8 border border-border bg-secondary p-5 text-sm leading-relaxed font-medium">
            {emailNotice === "confirmation" ? (
              <>
                We sent a confirmation link to <span className="font-semibold">{email}</span>. Click
                it, then come back and sign in.
              </>
            ) : (
              <>
                If an account exists for <span className="font-semibold">{email}</span>, a password
                reset link has been sent.
              </>
            )}
          </div>
        ) : (
          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            {mode === "signup" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="first-name">First name</Label>
                  <Input
                    id="first-name"
                    autoComplete="given-name"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last-name">Last name</Label>
                  <Input
                    id="last-name"
                    autoComplete="family-name"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>
            )}
            {mode !== "reset" && (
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
            )}
            {mode !== "recovery" && (
              <div className="space-y-2">
                <Label htmlFor="password">{mode === "reset" ? "New password" : "Password"}</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-11"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}
            {mode === "signin" && (
              <button
                type="button"
                className="text-sm font-semibold underline underline-offset-4"
                onClick={() => setMode("recovery")}
              >
                Forgot password?
              </button>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy
                ? "Please wait..."
                : mode === "signup"
                  ? "Sign up"
                  : mode === "recovery"
                    ? "Send reset link"
                    : mode === "reset"
                      ? "Update password"
                      : "Sign in"}
            </Button>
          </form>
        )}

        {!checkEmail && mode !== "recovery" && mode !== "reset" && (
          <>
            <div className="my-6 flex items-center gap-3 text-xs font-semibold text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              OR
              <span className="h-px flex-1 bg-border" />
            </div>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              onClick={handleGoogleSignIn}
              disabled={busy}
            >
              <Mail className="h-4 w-4" />
              Continue with Google
            </Button>
          </>
        )}

        {(mode === "recovery" || mode === "reset") && (
          <p className="mt-6 text-sm font-medium">
            Remembered your password?{" "}
            <button
              type="button"
              className="font-semibold text-foreground underline decoration-2 underline-offset-4"
              onClick={() => {
                setCheckEmail(false);
                setMode("signin");
              }}
            >
              Back to sign in
            </button>
          </p>
        )}

        <p className="mt-6 text-sm font-medium">
          {mode === "signup" ? "Already have an account?" : "New here?"}{" "}
          <button
            type="button"
            className="font-semibold text-foreground underline decoration-2 underline-offset-4"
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
