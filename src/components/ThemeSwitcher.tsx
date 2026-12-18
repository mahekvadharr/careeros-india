import { useEffect, useState } from "react";
import { Moon, Sun, Sunset } from "lucide-react";
import { THEMES, setTheme, useTheme, type ThemeId } from "@/lib/theme";

const ICON: Record<ThemeId, typeof Moon> = { night: Moon, day: Sun, dusk: Sunset };

export function ThemeSwitcher({ className = "" }: { className?: string }) {
  const theme = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const active = mounted ? theme : "night";
  return (
    <div className={`inline-flex items-center gap-0.5 rounded-full border border-border/70 bg-background/50 backdrop-blur p-0.5 ${className}`} role="group" aria-label="Choose mood">
      {THEMES.map(({ id, label }) => {
        const Icon = ICON[id];
        return (
          <button key={id} type="button" onClick={() => setTheme(id)} aria-label={`${label} mood`} title={`${label} mood`}
            className={`h-7 w-7 rounded-full grid place-items-center transition ${active === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            <Icon className="h-3.5 w-3.5" />
          </button>
        );
      })}
    </div>
  );
}
