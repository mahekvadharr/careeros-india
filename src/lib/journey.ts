// Pure helpers shared by server + client.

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

export const REALMS = [
  { no: 1, name: "Village of Beginnings", theme: "village", color: "#6fcf97", focus: "Foundations and fundamentals" },
  { no: 2, name: "Forest of Skills", theme: "forest", color: "#2fa37a", focus: "Core skills for your target role" },
  { no: 3, name: "Mountain of Projects", theme: "mountain", color: "#7aa2ff", focus: "Build real things" },
  { no: 4, name: "Citadel of Proof", theme: "citadel", color: "#b388ff", focus: "Resume, network, interview prep" },
  { no: 5, name: "Castle of Destiny", theme: "castle", color: "#c6a15b", focus: "Apply, interview, land the dream" },
] as const;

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
  hours?: number;
  boss?: boolean;
  done: boolean;
  resources?: { learn?: string; practice?: string; roadmap?: string; youtube?: string };
};

export type Realm = {
  level_no: number;
  title: string;
  story?: string | null;
  checkpoints: Checkpoint[];
};

export function realmState(realms: Realm[]) {
  // A realm is cleared when all checkpoints are done; unlocked if all earlier realms are cleared.
  let currentNo = realms.length ? realms[realms.length - 1].level_no : 1;
  let found = false;
  const states = realms.map((r) => {
    const cleared = r.checkpoints.length > 0 && r.checkpoints.every((c) => c.done);
    return { no: r.level_no, cleared };
  });
  for (const s of states) {
    if (!s.cleared && !found) { currentNo = s.no; found = true; }
  }
  const allCleared = states.length > 0 && states.every((s) => s.cleared);
  return { states, currentNo, allCleared };
}
