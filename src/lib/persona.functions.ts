import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { callGemini } from "./ai.server";
import { calcReadiness } from "./readiness.server";
import { REALMS, type Checkpoint, type Realm } from "./journey";

const PersonaSchema = z.object({
  hero_name: z.string().trim().max(40).nullable().optional(),
  archetype: z.enum(["builder", "scholar", "hustler", "explorer"]),
  stage: z.string().trim().max(60).nullable().optional(),
  semester: z.number().int().min(1).max(8).nullable().optional(),
  knowledge_level: z.number().int().min(1).max(5),
  confidence_level: z.number().int().min(1).max(10),
  ambition: z.string().trim().max(200).nullable().optional(),
  big_dream: z.string().trim().max(300).nullable().optional(),
  standing: z.string().trim().max(400).nullable().optional(),
  goal_statement: z.string().trim().max(400).nullable().optional(),
  aims: z.array(z.string().trim().min(1).max(80)).max(8),
  avatar: z.record(z.string(), z.string()),
  target_career: z.string().trim().max(120).nullable().optional(),
  dream_companies: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
});

/* eslint-disable @typescript-eslint/no-explicit-any */

export const getJourney = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase as any;
    const userId = context.userId;
    const [{ data: profile }, { data: persona }, { data: levels }] = await Promise.all([
      sb.from("profiles").select("full_name, xp, streak_days, career_score, target_career, dream_companies, year").eq("user_id", userId).maybeSingle(),
      sb.from("personas").select("*").eq("user_id", userId).maybeSingle(),
      sb.from("journey_levels").select("level_no, title, story, checkpoints").eq("user_id", userId).order("level_no", { ascending: true }),
    ]);
    return { profile, persona, realms: ((levels ?? []) as Realm[]) };
  });

export const savePersona = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => PersonaSchema.parse(input))
  .handler(async ({ data, context }) => {
    const sb = context.supabase as any;
    const userId = context.userId;
    const { target_career, dream_companies, ...persona } = data;
    const { error } = await sb
      .from("personas")
      .upsert({ user_id: userId, ...persona, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (error) throw new Error(error.message);

    const mirror: Record<string, unknown> = {};
    if (target_career) mirror.target_career = target_career;
    if (dream_companies && dream_companies.length) mirror.dream_companies = dream_companies;
    if (persona.semester) mirror.year = Math.min(5, Math.ceil(persona.semester / 2));
    if (persona.confidence_level) mirror.confidence_level = persona.confidence_level;
    if (Object.keys(mirror).length) await sb.from("profiles").update(mirror).eq("user_id", userId);
    return { ok: true };
  });

function realmsTool(n: number) {
  return {
    type: "function",
    function: {
      name: "emit_realms",
      description: `Emit exactly ${n} realms (levels) of a gamified career journey, each with 3-4 checkpoints.`,
      parameters: {
        type: "object",
        properties: {
          realms: {
            type: "array",
            minItems: n,
            maxItems: n,
            items: {
              type: "object",
              properties: {
                story: { type: "string", description: "One vivid, lightly playful sentence of quest narrative for this realm." },
                checkpoints: {
                  type: "array",
                  minItems: 3,
                  maxItems: 4,
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string", description: "Small, specific, doable task (max 12 words)." },
                      detail: { type: "string" },
                      category: { type: "string", enum: ["learn", "build", "apply", "network", "review"] },
                      hours: { type: "number" },
                    },
                    required: ["title", "detail", "category", "hours"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["story", "checkpoints"],
              additionalProperties: false,
            },
          },
        },
        required: ["realms"],
        additionalProperties: false,
      },
    },
  };
}

const TONE = "Tone: friendly and slightly casual, written for Indian Gen Z college students. Keep checkpoint titles clear and professional; realm story lines may be playful and light (no cringe, no heavy slang). Never invent URLs.";

async function loadHero(sb: any, userId: string) {
  const [{ data: persona }, { data: profile }] = await Promise.all([
    sb.from("personas").select("*").eq("user_id", userId).maybeSingle(),
    sb.from("profiles").select("*").eq("user_id", userId).maybeSingle(),
  ]);
  if (!persona) throw new Error("Create your persona first.");
  const brief = `Hero: ${persona.hero_name ?? "Student"}. Archetype: ${persona.archetype}. Stage: ${persona.stage}. Semester: ${persona.semester}. Knowledge level (1-5): ${persona.knowledge_level}. Confidence (1-10): ${persona.confidence_level}.
Target career: ${profile?.target_career ?? "?"}. Dream companies: ${(profile?.dream_companies ?? []).join(", ")}.
Current skills: ${(profile?.current_skills ?? []).join(", ") || "none listed"}.
Where they stand now: ${persona.standing ?? "?"}. Ambition: ${persona.ambition ?? "?"}. Big scary dream: ${persona.big_dream ?? "?"}. Goal: ${persona.goal_statement ?? "?"}. Aims: ${(persona.aims ?? []).join("; ")}. Weekly hours: ${profile?.weekly_hours ?? 8}.`;
  return brief;
}

async function forge(sb: any, userId: string, startNo: number, sys: string, brief: string) {
  const metas = REALMS.filter((r) => r.no >= startNo && r.no < startNo + 5);
  const { toolArguments } = await callGemini({
    messages: [{ role: "system", content: sys }, { role: "user", content: brief }],
    tools: [realmsTool(5)],
    tool_choice: { type: "function", function: { name: "emit_realms" } },
  });
  const raw = ((toolArguments as { realms?: any[] })?.realms ?? []).slice(0, 5);
  if (raw.length < 5) throw new Error("The oracle gave an incomplete map. Please try again.");

  const { lookupSkillFromText } = await import("./resource-db.server");
  return raw.map((r, i) => {
    const no = metas[i].no;
    const cps = (r.checkpoints ?? []) as any[];
    const checkpoints: Checkpoint[] = cps.map((c, j) => {
      const db = lookupSkillFromText(`${c.title ?? ""} ${c.detail ?? ""}`);
      return {
        id: `${no}-${j + 1}`,
        title: String(c.title ?? "Checkpoint"),
        detail: String(c.detail ?? ""),
        category: String(c.category ?? "learn"),
        hours: Number(c.hours ?? 2),
        boss: j === cps.length - 1,
        done: false,
        resources: db
          ? { learn: db.course ?? db.docs ?? "", practice: db.practice ?? "", roadmap: db.roadmap ?? "", youtube: db.videos?.[0]?.url ?? "" }
          : undefined,
      };
    });
    return { user_id: userId, level_no: no, title: metas[i].name, story: String(r.story ?? ""), checkpoints };
  });
}

export const generateRealms = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase as any;
    const userId = context.userId;
    const brief = await loadHero(sb, userId);
    const m = REALMS.slice(0, 5);
    const sys = `You design a gamified 5-realm career journey (Act I: student to dream job) for an Indian engineering student. Realms in order:
${m.map((r) => `${r.no}. ${r.name} (${r.purpose}) — ${r.focus}`).join("\n")}
Each realm has a distinct PURPOSE (shown in brackets); every checkpoint must serve that purpose and nothing else. Each realm has 3-4 concrete checkpoints (tasks of 1-6 hours each, specific and verifiable, e.g. "Solve 10 array problems on LeetCode"). Difficulty must climb. The LAST checkpoint of each realm is a boss challenge that proves the realm. Tailor everything to the student's target career, semester, knowledge level, current standing and dream. ${TONE}`;
    const rows = await forge(sb, userId, 1, sys, brief);
    await sb.from("journey_levels").delete().eq("user_id", userId);
    const { error } = await sb.from("journey_levels").insert(rows);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Act II: life after the Castle of Mastery (offer, first job, craft, network, legacy).
export const generateActTwo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase as any;
    const userId = context.userId;
    const { data: lv } = await sb.from("journey_levels").select("level_no, checkpoints").eq("user_id", userId).order("level_no");
    const list = (lv ?? []) as Array<{ level_no: number; checkpoints: Checkpoint[] }>;
    const act1 = list.filter((l) => l.level_no <= 5);
    if (act1.length < 5 || !act1.every((l) => l.checkpoints.every((c) => c.done))) throw new Error("Clear Act I first. The Castle of Mastery must fall before Act II opens.");
    if (list.some((l) => l.level_no >= 6)) return { ok: true, already: true };

    const brief = await loadHero(sb, userId);
    const m = REALMS.slice(5, 10);
    const sys = `You design Act II of a gamified career journey for an Indian engineer who has just cleared Act I (landed or nearly landed their dream role). Realms in order:
${m.map((r) => `${r.no}. ${r.name} (${r.purpose}) — ${r.focus}`).join("\n")}
Each realm has 3-4 concrete checkpoints (1-6 hours each, specific and verifiable). Difficulty climbs. The LAST checkpoint of each realm is a boss challenge. Make it practical: offer comparison and negotiation, first-90-days habits, deepening craft in their target career, mentoring/networking/building in public, and long-term leadership or specialisation. ${TONE}`;
    const rows = await forge(sb, userId, 6, sys, brief);
    const { error } = await sb.from("journey_levels").insert(rows);
    if (error) throw new Error(error.message);
    return { ok: true, already: false };
  });

// A proof link must be a public https URL that isn't obviously fake, hasn't been used on another checkpoint, and isn't a dead page.
async function checkProof(raw: string, used: string[]): Promise<string> {
  let u: URL;
  try { u = new URL(raw); } catch { throw new Error("That doesn't look like a link. Paste the full URL, starting with https://"); }
  if (u.protocol !== "https:") throw new Error("Proof links must start with https://");
  const host = u.hostname.toLowerCase();
  if (!host.includes(".") || host === "localhost" || /^(\d+\.){3}\d+$/.test(host) || /example\.(com|org)$/.test(host)) throw new Error("Use a real public link to your work.");
  if (u.pathname === "/" && !u.search && /^(www\.)?(github|linkedin|google|youtube|leetcode)\.com$/.test(host)) throw new Error("That link goes to a homepage. Link to your actual work (repo, post, profile page).");
  const clean = u.toString();
  if (used.includes(clean)) throw new Error("You already used this link for another checkpoint. Each checkpoint needs its own proof.");
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 5000);
    const r = await fetch(clean, { method: "GET", redirect: "follow", signal: ctl.signal, headers: { "user-agent": "CareerOS-ProofCheck/1.0" } });
    clearTimeout(t);
    if (r.status === 404 || r.status === 410) throw new Error("That link returns 'not found'. Check it is public and try again.");
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("That link returns")) throw e;
    /* network errors / bot-blocking sites: accept the link, we only reject clearly dead pages */
  }
  return clean;
}

export const clearCheckpoint = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ checkpointId: z.string().regex(/^\d+-\d+$/), proof: z.string().trim().max(300).optional() }).parse(input))
  .handler(async ({ data, context }) => {
    const sb = context.supabase as any;
    const userId = context.userId;
    const levelNo = Number(data.checkpointId.split("-")[0]);

    const { data: levels } = await sb
      .from("journey_levels").select("id, level_no, checkpoints").eq("user_id", userId).order("level_no", { ascending: true });
    const list = (levels ?? []) as Array<{ id: string; level_no: number; checkpoints: Checkpoint[] }>;
    const target = list.find((l) => l.level_no === levelNo);
    if (!target) throw new Error("Realm not found.");

    // Gate: every earlier realm must be fully cleared.
    for (const l of list) {
      if (l.level_no < levelNo && !l.checkpoints.every((c) => c.done)) {
        throw new Error("This realm is still sealed. Clear the previous realm first.");
      }
    }
    const cp = target.checkpoints.find((c) => c.id === data.checkpointId);
    if (!cp) throw new Error("Checkpoint not found.");
    let proof: string | undefined;
    if (data.proof) proof = await checkProof(data.proof, list.flatMap((l) => l.checkpoints).filter((c) => c.id !== cp.id).map((c) => c.proof ?? ""));
    if (cp.boss && !proof) throw new Error("Boss challenges need proof. Paste a link to your work (GitHub repo, deployed site, LinkedIn post, certificate, etc.).");
    if (cp.done) return { alreadyDone: true, xpAwarded: 0, totalXp: null as number | null, realmCleared: false, boss: false };

    const checkpoints = target.checkpoints.map((c) => (c.id === cp.id ? { ...c, done: true, ...(proof ? { proof, proof_at: new Date().toISOString() } : {}) } : c));
    await sb.from("journey_levels").update({ checkpoints }).eq("id", target.id);

    const realmCleared = checkpoints.every((c) => c.done);
    const xpAwarded = (cp.boss ? 60 : 25) + (realmCleared ? 100 : 0);

    const { data: prof } = await sb.from("profiles").select("xp, streak_days, last_active_date").eq("user_id", userId).maybeSingle();
    const today = new Date().toISOString().slice(0, 10);
    const last = prof?.last_active_date as string | null | undefined;
    let streak = prof?.streak_days ?? 0;
    if (last !== today) {
      streak = last && new Date(today).getTime() - new Date(last).getTime() === 86400000 ? streak + 1 : 1;
    }
    const totalXp = (prof?.xp ?? 0) + xpAwarded;
    await sb.from("profiles").update({ xp: totalXp, streak_days: streak, last_active_date: today }).eq("user_id", userId);
    try { await calcReadiness(context.supabase, userId); } catch { /* best-effort */ }

    return { alreadyDone: false, xpAwarded, totalXp, realmCleared, boss: !!cp.boss, streak };
  });
