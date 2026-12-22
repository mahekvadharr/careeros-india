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
  { no: 1, act: 1, name: "Village of Knowledge", purpose: "Knowledge Realm", theme: "village", color: "#6fcf97", focus: "Courses and learning: fundamentals, core CS, the theory your target role needs" },
  { no: 2, act: 1, name: "Forge of Builders", purpose: "Builder's Realm", theme: "forest", color: "#2fa37a", focus: "Projects and practical skills: build and publish real things with the right tools" },
  { no: 3, act: 1, name: "Mountain of Opportunity", purpose: "Opportunity Realm", theme: "mountain", color: "#7aa2ff", focus: "Internships and applications: resume, profiles, applying, tracking responses" },
  { no: 4, act: 1, name: "Citadel of Connections", purpose: "Network Realm", theme: "citadel", color: "#b388ff", focus: "Connections and communication: LinkedIn, referrals, cold outreach, talking about your work" },
  { no: 5, act: 1, name: "Castle of Mastery", purpose: "Mastery Realm", theme: "castle", color: "#E3B65B", focus: "Advanced skills and career readiness: mock interviews, system thinking, placement prep" },
  { no: 6, act: 2, name: "Gates of the Offer", purpose: "Offer Realm", theme: "citadel", color: "#ff8a5c", focus: "Negotiate, decide, prepare to join" },
  { no: 7, act: 2, name: "Guild of First Days", purpose: "Onboarding Realm", theme: "village", color: "#ff6bb5", focus: "Your first 90 days on the job" },
  { no: 8, act: 2, name: "Tower of Craft", purpose: "Craft Realm", theme: "mountain", color: "#5fd4ff", focus: "Go deep, become the person people ask" },
  { no: 9, act: 2, name: "Bridge of Mentors", purpose: "Mentor Realm", theme: "forest", color: "#a3e635", focus: "Network, mentor, build in public" },
  { no: 10, act: 2, name: "Summit of Legends", purpose: "Legacy Realm", theme: "castle", color: "#ffd86b", focus: "Lead, specialise, leave a legacy" },
] as const;
export const ACT1_COUNT = 5;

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
  proof?: string;
  proof_at?: string;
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
  const sorted = [...realms].sort((x, y) => x.level_no - y.level_no);
  const states = sorted.map((r) => ({ no: r.level_no, cleared: r.checkpoints.length > 0 && r.checkpoints.every((c) => c.done) }));
  const firstOpen = states.find((s) => !s.cleared);
  const generated = sorted.length;
  const allCleared = generated > 0 && !firstOpen;
  // If everything generated is cleared, the next realm is sealed until the next act is forged.
  const currentNo = firstOpen ? firstOpen.no : Math.min(generated + 1, REALMS.length);
  return { states, currentNo, allCleared, generated, act1Done: generated >= ACT1_COUNT && states.slice(0, ACT1_COUNT).every((s) => s.cleared) };
}
