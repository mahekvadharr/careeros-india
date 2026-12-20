import { useEffect, useState } from "react";
import { Moon, Sun, Sunset, Clock } from "lucide-react";
import { THEMES, setTheme, getPref, type ThemePref } from "@/lib/theme";

const ICON: Record<ThemePref, typeof Moon> = { night: Moon, day: Sun, dusk: Sunset, auto: Clock };
const OPTIONS: { id: ThemePref; label: string }[] = [...THEMES, { id: "auto", label: "Auto (follows the time of day)" }];

export function ThemeSwitcher({ className = "" }: { className?: string }) {
  const [pref, setPref] = useState<ThemePref>("night");
  useEffect(() => {
    setPref(getPref());
    const h = () => setPref(getPref());
    window.addEventListener("careeros-pref", h);
    return () => window.removeEventListener("careeros-pref", h);
  }, []);
  const active = pref;
  return (
    <div className={`inline-flex items-center gap-0.5 rounded-full border border-border/70 bg-background/50 backdrop-blur p-0.5 ${className}`} role="group" aria-label="Choose mood">
      {OPTIONS.map(({ id, label }) => {
        const Icon = ICON[id];
        return (
          <button key={id} type="button" onClick={() => { setTheme(id); setPref(id); }} aria-label={`${label} mood`} title={`${label} mood`}
            className={`h-7 w-7 rounded-full grid place-items-center transition ${active === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            <Icon className="h-3.5 w-3.5" />
          </button>
        );
      })}
    </div>
  );
}
