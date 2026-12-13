import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Task = { done?: boolean; category?: string };

// Real, activity-based readiness. Every number comes from something the user actually did.
// Column names are kept for DB compatibility:
//   projects_score       -> "build" tasks completed (last 8 weeks)
//   certifications_score -> "learn" tasks completed (last 8 weeks)
//   linkedin_score       -> profile completeness
export const computeReadiness = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    const [{ data: profile }, { data: latestResume }, { data: roadmap }, { data: weeks }] = await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("resume_analyses").select("overall_score").eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("roadmaps").select("semesters").eq("user_id", userId).maybeSingle(),
      supabase.from("weekly_tasks").select("tasks, week_start").eq("user_id", userId).order("week_start", { ascending: false }).limit(8),
    ]);

    const skillsCount = (profile?.current_skills ?? []).length;
    const resumeScore = latestResume?.overall_score ?? 0;
    const skillsScore = Math.min(100, skillsCount * 8);

    const semesters = (roadmap?.semesters as unknown[] | undefined)?.length ?? 0;
    const roadmapScore = Math.min(100, semesters * 14);

    const allTasks = (weeks ?? []).flatMap((w) => (w.tasks as Task[] | null) ?? []);
    const doneBy = (cat: string) => allTasks.filter((t) => t.done && t.category === cat).length;
    const projectsScore = Math.min(100, doneBy("build") * 25);
    const certificationsScore = Math.min(100, doneBy("learn") * 20);

    const completenessFields = [
      profile?.full_name, profile?.branch, profile?.year, profile?.target_career,
      (profile?.dream_companies ?? []).length ? "y" : null,
      skillsCount ? "y" : null,
    ];
    const linkedinScore = Math.round((completenessFields.filter(Boolean).length / completenessFields.length) * 100);

    const current = (weeks?.[0]?.tasks as Task[] | undefined) ?? [];
    const weeklyBoost = current.length
      ? Math.round((current.filter((t) => t.done).length / current.length) * 10)
      : 0;
    const streakBoost = Math.min(5, Math.floor((profile?.streak_days ?? 0) / 2));

    const total = Math.min(
      100,
      Math.round(
        resumeScore * 0.25 +
        skillsScore * 0.2 +
        projectsScore * 0.15 +
        certificationsScore * 0.1 +
        linkedinScore * 0.1 +
        roadmapScore * 0.2,
      ) + weeklyBoost + streakBoost,
    );

    const missing: string[] = [];
    const plan: Array<{ title: string; detail: string }> = [];
    if (resumeScore < 60) { missing.push("Resume below 60"); plan.push({ title: "Upload and improve resume", detail: "Run Resume Analyzer to lift your ATS and keyword scores above 70." }); }
    if (skillsCount < 6) { missing.push("Skills coverage thin"); plan.push({ title: "Add 3+ role-relevant skills", detail: "Learn a skill this month and add it to your profile." }); }
    if (semesters === 0) { missing.push("No roadmap"); plan.push({ title: "Generate your career roadmap", detail: "Go to Career GPS and build a semester-wise plan." }); }
    if (projectsScore < 50) { missing.push("Few build tasks completed"); plan.push({ title: "Ship something", detail: "Complete 2+ 'build' tasks in Weekly Plan to show real project work." }); }
    if (certificationsScore < 40) { missing.push("Few learning tasks completed"); plan.push({ title: "Finish learning tasks", detail: "Complete 2+ 'learn' tasks in Weekly Plan." }); }
    if (linkedinScore < 100) { missing.push("Profile incomplete"); plan.push({ title: "Complete your profile", detail: "Fill branch, year, target career, dream companies and skills." }); }

    const estimated_weeks = Math.max(4, Math.round((100 - total) / 8));

    const { data: row, error } = await supabase
      .from("readiness_scores")
      .upsert(
        {
          user_id: userId,
          total_score: total,
          resume_score: resumeScore,
          skills_score: skillsScore,
          projects_score: projectsScore,
          certifications_score: certificationsScore,
          linkedin_score: linkedinScore,
          roadmap_score: roadmapScore,
          improvement_plan: plan as never,
          missing_items: missing as never,
          estimated_weeks,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      )
      .select()
      .single();
    if (error) throw new Error(error.message);

    // Keep the headline career score in sync (dashboard/profile read this).
    await supabase.from("profiles").update({ career_score: total }).eq("user_id", userId);

    return { readiness: row };
  });

export const getReadiness = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("readiness_scores")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    return { readiness: data };
  });
