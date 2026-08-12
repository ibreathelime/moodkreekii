import { Check, Moon, Palette, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ACCENTS, useTheme } from "@/hooks/useTheme";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";

  return (
    <Button
      variant="outline"
      size="icon"
      className={`h-8 w-8 ${className ?? ""}`}
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

/** Accent palette swatches. */
export function AccentPicker({ className }: { className?: string }) {
  const { accent, setAccent } = useTheme();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className={`h-8 w-8 ${className ?? ""}`}
          aria-label="Change colour theme"
          title="Colour theme"
        >
          <Palette className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 space-y-3">
        <p className="nb-label text-[10px] tracking-widest text-muted-foreground uppercase">
          Colour theme
        </p>
        <div className="grid grid-cols-6 gap-2">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setAccent(a.id)}
              title={a.label}
              aria-label={a.label}
              aria-pressed={accent === a.id}
              className={`grid h-7 w-7 place-items-center rounded-full border transition ${
                accent === a.id ? "border-foreground" : "border-border hover:scale-110"
              }`}
              style={{ backgroundColor: a.swatch }}
            >
              {accent === a.id && <Check className="h-3.5 w-3.5 text-white" />}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">
          {ACCENTS.find((a) => a.id === accent)?.label}
        </p>
      </PopoverContent>
    </Popover>
  );
}
