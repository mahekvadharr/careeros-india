import { useSyncExternalStore } from "react";

export type ThemeId = "night" | "day" | "dusk";
export type ThemePref = ThemeId | "auto";
export const THEMES: { id: ThemeId; label: string }[] = [
  { id: "night", label: "Night" },
  { id: "day", label: "Day" },
  { id: "dusk", label: "Dusk" },
];

const KEY = "careeros_theme";
const EVT = "careeros-theme";

export function getTheme(): ThemeId {
  if (typeof document === "undefined") return "night";
  const t = document.documentElement.dataset.theme as ThemeId | undefined;
  return t === "day" || t === "dusk" ? t : "night";
}

export function themeForHour(h: number): ThemeId {
  if (h >= 6 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}

function apply(t: ThemeId) {
  const el = document.documentElement;
  el.dataset.theme = t;
  el.classList.toggle("dark", t !== "day");
  window.dispatchEvent(new Event(EVT));
}

export function getPref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "auto" || v === "day" || v === "dusk" || v === "night") return v;
  } catch { /* ignore */ }
  return "night";
}

export function setTheme(pref: ThemePref) {
  try { localStorage.setItem(KEY, pref); } catch { /* ignore */ }
  apply(pref === "auto" ? themeForHour(new Date().getHours()) : pref);
  window.dispatchEvent(new Event("careeros-pref"));
}

// Call once in the app shell: keeps "auto" in step with the clock.
export function startAutoTheme() {
  const tick = () => { if (getPref() === "auto") apply(themeForHour(new Date().getHours())); };
  tick();
  const id = window.setInterval(tick, 5 * 60 * 1000);
  return () => window.clearInterval(id);
}

function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  return () => window.removeEventListener(EVT, cb);
}

export function useTheme(): ThemeId {
  return useSyncExternalStore(subscribe, getTheme, () => "night");
}

// Runs before first paint so there is no flash of the wrong theme.
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem("${KEY}");if(t==="auto"){var h=new Date().getHours();t=h>=6&&h<17?"day":h>=17&&h<20?"dusk":"night";}if(t==="day"||t==="dusk"||t==="night"){var e=document.documentElement;e.dataset.theme=t;if(t==="day")e.classList.remove("dark");}}catch(e){}`;

export type SceneTheme = {
  bg: string; fog: string; fogNear: number; fogFar: number;
  ambient: number; dir: string; dirI: number;
  stars: boolean; clouds: boolean;
  lockedIsland: string; underside: string; stone: string; label: string; labelSub: string;
  pedestal: string; ring: string;
};

export const SCENE: Record<ThemeId, SceneTheme> = {
  night: { bg: "#070916", fog: "#070916", fogNear: 24, fogFar: 80, ambient: 0.7, dir: "#c7d4ff", dirI: 1, stars: true, clouds: false,
    lockedIsland: "#3d4780", underside: "#262e5c", stone: "#3d4780", label: "#ffffff", labelSub: "#8a8fa8", pedestal: "#141a33", ring: "#ffffff" },
  day: { bg: "#bfe2ff", fog: "#d9ecff", fogNear: 26, fogFar: 85, ambient: 1.25, dir: "#fff4dc", dirI: 1.5, stars: false, clouds: true,
    lockedIsland: "#b4bfd8", underside: "#8f9cc2", stone: "#aab6d4", label: "#1d2340", labelSub: "#5a6390", pedestal: "#f2e6d4", ring: "#ffffff" },
  dusk: { bg: "#160a33", fog: "#1d0d40", fogNear: 24, fogFar: 80, ambient: 0.75, dir: "#ffb4e6", dirI: 1.05, stars: true, clouds: false,
    lockedIsland: "#5a3f93", underside: "#3a2670", stone: "#5a3f93", label: "#ffffff", labelSub: "#c3a6ff", pedestal: "#2a1659", ring: "#ffd1f0" },
};
