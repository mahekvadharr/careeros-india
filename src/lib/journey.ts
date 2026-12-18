// Pure helpers shared by server + client. No imports from server-only code.

export const ARCHETYPES = [
  { id: "builder", label: "Builder", blurb: "Ships projects, learns by making.", color: "#c6a15b" },
  { id: "scholar", label: "Scholar", blurb: "Goes deep. Fundamentals first.", color: "#7aa2ff" },
  { id: "hustler", label: "Hustler", blurb: "Networks, applies, moves fast.", color: "#ff7a7a" },
  { id: "explorer", label: "Explorer", blurb: "Tries many paths, finds the fit.", color: "#5fd4b0" },
] as const;
export type ArchetypeId = (typeof ARCHETYPES)[number]["id"];

export const STAGES = [
  "Just starting out",
  "Learning the basics",
  "Building projects",
  "Preparing for internships",
  "Preparing for placements",
  "Already interning / placed",
];

export const KNOWLEDGE_LABELS = ["Beginner", "Learning", "Comfortable", "Strong", "Expert"];

export const LEVEL_TITLES = [
  "Wanderer", "Apprentice", "Pathfinder", "Adept", "Ranger",
  "Vanguard", "Champion", "Warden", "Archmage", "Legend",
];

// XP needed to *reach* level n (n>=1): 0, 50, 200, 450, 800 ...  (50 * (n-1)^2)
export function xpForLevel(n: number) {
  return 50 * (n - 1) * (n - 1);
}

export function levelFromXp(xp: number) {
  const x = Math.max(0, xp || 0);
  let level = Math.floor(Math.sqrt(x / 50)) + 1;
  level = Math.max(1, Math.min(50, level));
  const cur = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return {
    level,
    title: LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, Math.floor((level - 1) / 2))],
    xpIntoLevel: x - cur,
    xpForNext: next - cur,
    pct: Math.round(((x - cur) / (next - cur)) * 100),
  };
}

export type Checkpoint = {
  id: string;
  title: string;
  detail?: string;
  category?: string;
  done: boolean;
  region: string;
};
