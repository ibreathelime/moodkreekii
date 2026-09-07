import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Eye, EyeOff, Loader2, Settings, Unlink } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { connectPinterest } from "@/lib/pinterest";
import { supabase } from "@/integrations/supabase/client";

type Props = {
  user: User;
};

function metadataName(user: User) {
  const metadata = user.user_metadata;
  return {
    firstName: String(metadata.first_name ?? metadata.given_name ?? ""),
    lastName: String(metadata.last_name ?? metadata.family_name ?? ""),
  };
}

export function SettingsDialog({ user }: Props) {
  const initialName = metadataName(user);
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState(initialName.firstName);
  const [lastName, setLastName] = useState(initialName.lastName);
  const [email, setEmail] = useState(user.email ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pinterestConnected, setPinterestConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPinterestConnected(
      window.localStorage.getItem(`moodkreek:pinterest:${user.id}`) === "connected",
    );
  }, [user.id, open]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const data = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      full_name: `${firstName.trim()} ${lastName.trim()}`.trim(),
    };
    const updates: { data: typeof data; email?: string; password?: string } = { data };
    if (email.trim() && email.trim() !== user.email) updates.email = email.trim();
    if (password) updates.password = password;

    const { error } = await supabase.auth.updateUser(updates);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setPassword("");
    toast.success(
      updates.email
        ? "Profile saved. Check your email to confirm the new address."
        : "Profile saved",
    );
    setOpen(false);
  };

  const handlePinterest = async () => {
    if (pinterestConnected) {
      window.localStorage.removeItem(`moodkreek:pinterest:${user.id}`);
      setPinterestConnected(false);
      toast.success("Pinterest disconnected");
      return;
    }
    setConnecting(true);
    try {
      await connectPinterest();
      window.localStorage.setItem(`moodkreek:pinterest:${user.id}`, "connected");
      setPinterestConnected(true);
      toast.success("Pinterest connected");
    } finally {
      setConnecting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Open settings" title="Settings">
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Account settings</DialogTitle>
          <DialogDescription>
            Keep your Moodkreek profile and connected services up to date.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-5" onSubmit={handleSave}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="settings-first-name">First name</Label>
              <Input
                id="settings-first-name"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-last-name">Last name</Label>
              <Input
                id="settings-last-name"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="settings-email">Email</Label>
            <Input
              id="settings-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="settings-password">New password</Label>
            <div className="relative">
              <Input
                id="settings-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={password ? 6 : undefined}
                placeholder="Leave blank to keep your password"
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

          <div className="border-t border-border pt-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-sm font-semibold">Pinterest</h3>
                <p className="mt-1 text-xs font-medium text-muted-foreground">
                  {pinterestConnected
                    ? "Connected to the Moodkreek Pinterest workspace."
                    : "Connect to import saved inspiration."}
                </p>
              </div>
              <Button
                type="button"
                variant={pinterestConnected ? "outline" : "secondary"}
                size="sm"
                onClick={handlePinterest}
                disabled={connecting}
              >
                {connecting ? (
                  <Loader2 className="animate-spin" />
                ) : pinterestConnected ? (
                  <Unlink />
                ) : null}
                {connecting ? "Connecting..." : pinterestConnected ? "Disconnect" : "Connect"}
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
