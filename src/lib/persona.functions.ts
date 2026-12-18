import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Checkpoint } from "./journey";

const PersonaSchema = z.object({
  hero_name: z.string().trim().max(40).nullable().optional(),
  archetype: z.enum(["builder", "scholar", "hustler", "explorer"]),
  stage: z.string().trim().max(60).nullable().optional(),
  semester: z.number().int().min(1).max(8).nullable().optional(),
  knowledge_level: z.number().int().min(1).max(5),
  ambition: z.string().trim().max(200).nullable().optional(),
  goal_statement: z.string().trim().max(400).nullable().optional(),
  aims: z.array(z.string().trim().min(1).max(80)).max(8),
  accent: z.string().trim().max(20).optional(),
  // mirrored to profiles
  target_career: z.string().trim().max(120).nullable().optional(),
  dream_companies: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
});

export const getJourney = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sb = supabase as any;

    const [{ data: profile }, { data: persona }, { data: roadmap }, { data: weeks }] = await Promise.all([
      sb.from("profiles").select("full_name, xp, streak_days, career_score, target_career, dream_companies, year").eq("user_id", userId).maybeSingle(),
      sb.from("personas").select("*").eq("user_id", userId).maybeSingle(),
      sb.from("roadmaps").select("semesters").eq("user_id", userId).maybeSingle(),
      sb.from("weekly_tasks").select("tasks, week_start").eq("user_id", userId).order("week_start", { ascending: false }).limit(1),
    ]);

    const tasks = ((weeks?.[0]?.tasks as Array<{ id: string; title: string; detail?: string; category?: string; done?: boolean }>) ?? []);
    const checkpoints: Checkpoint[] = tasks.map((t) => ({
      id: t.id,
      title: t.title,
      detail: t.detail,
      category: t.category,
      done: !!t.done,
      region: "This week",
    }));

    const semesters = ((roadmap?.semesters as Array<{ semester: number; title: string; focus?: string }>) ?? []).map((s) => ({
      semester: s.semester,
      title: s.title,
      focus: s.focus ?? "",
    }));

    return { profile, persona, checkpoints, semesters };
  });

export const savePersona = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => PersonaSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sb = supabase as any;
    const { target_career, dream_companies, ...persona } = data;

    const { error } = await sb
      .from("personas")
      .upsert({ user_id: userId, ...persona, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (error) throw new Error(error.message);

    const mirror: Record<string, unknown> = {};
    if (target_career) mirror.target_career = target_career;
    if (dream_companies && dream_companies.length) mirror.dream_companies = dream_companies;
    if (persona.semester) mirror.year = Math.min(5, Math.ceil(persona.semester / 2));
    if (Object.keys(mirror).length) {
      await sb.from("profiles").update(mirror).eq("user_id", userId);
    }
    return { ok: true };
  });
