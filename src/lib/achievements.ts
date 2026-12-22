import type { Realm } from "./journey";

export type AchievementCtx = {
  realms: Realm[];
  xp: number;
  level: number;
  streak: number;
  hasPersona: boolean;
};
export type Achievement = { id: string; name: string; desc: string; icon: string; done: boolean; progress?: string };

const cats = (realms: Realm[], re: RegExp) =>
  realms.flatMap((r) => r.checkpoints).filter((c) => c.done && re.test(`${c.category ?? ""} ${c.title}`)).length;

export function computeAchievements(c: AchievementCtx): Achievement[] {
  const all = c.realms.flatMap((r) => r.checkpoints);
  const done = all.filter((x) => x.done).length;
  const bosses = all.filter((x) => x.boss && x.done).length;
  const cleared = c.realms.filter((r) => r.checkpoints.length > 0 && r.checkpoints.every((x) => x.done)).length;
  const projects = cats(c.realms, /project|build|deploy|publish|github/i);
  const apps = cats(c.realms, /apply|application|internship|resume/i);
  const net = cats(c.realms, /network|linkedin|referral|outreach|connect/i);
  const interview = cats(c.realms, /interview|mock/i);
  const A = (id: string, name: string, desc: string, icon: string, done: boolean, progress?: string): Achievement => ({ id, name, desc, icon, done, progress });
  return [
    A("hero", "Hero Born", "Create your persona and take your first step.", "🧙", c.hasPersona),
    A("first-cp", "First Blood", "Clear your first checkpoint.", "⚔️", done >= 1, `${Math.min(done, 1)}/1`),
    A("ten-cp", "Momentum", "Clear 10 checkpoints.", "🔥", done >= 10, `${Math.min(done, 10)}/10`),
    A("boss", "Boss Slayer", "Defeat your first realm boss.", "💀", bosses >= 1, `${Math.min(bosses, 1)}/1`),
    A("proof", "Proof of Work", "Submit a proof link for a checkpoint.", "🔗", all.some((x) => !!x.proof)),
    A("project", "First Project Built", "Clear a checkpoint that ships a real project.", "🛠️", projects >= 1),
    A("apply", "First Application", "Clear a checkpoint about applying or your resume.", "📨", apps >= 1),
    A("network", "Connector", "Clear a networking checkpoint.", "🤝", net >= 1),
    A("interview", "Interview Ready", "Clear an interview-prep checkpoint.", "🎤", interview >= 1),
    A("streak7", "7-Day Learning Streak", "Keep a 7-day streak.", "📆", c.streak >= 7, `${Math.min(c.streak, 7)}/7`),
    A("streak30", "30-Day Learning Streak", "Keep a 30-day streak.", "🏔️", c.streak >= 30, `${Math.min(c.streak, 30)}/30`),
    A("lv5", "Rising Star", "Reach level 5.", "⭐", c.level >= 5, `${Math.min(c.level, 5)}/5`),
    A("act1", "Castle Conquered", "Clear all five realms of Act I.", "🏰", cleared >= 5, `${Math.min(cleared, 5)}/5`),
    A("act2", "Legend", "Clear all ten realms.", "👑", cleared >= 10, `${Math.min(cleared, 10)}/10`),
  ];
}

// Oracle (mentor NPC) message, derived from real progress.
export function oracleSays(c: AchievementCtx, nextTitle?: string, realmPurpose?: string): string {
  if (!c.hasPersona) return "Every hero needs a face and a goal. Build yours, then I'll draw your map.";
  if (c.realms.length === 0) return "Your map is blank. Let me forge your realms from your goals.";
  if (!nextTitle) return "Every realm you've opened is cleared. Unlock the next act, or ask me what a stronger dream looks like.";
  if (c.streak === 0) return `Your streak is cold. One small checkpoint restarts it: "${nextTitle}".`;
  return `Next in the ${realmPurpose ?? "current realm"}: "${nextTitle}". Do that one thing, then tell me how it went.`;
}
