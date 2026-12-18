import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { calcReadiness } from "./readiness.server";

// Real, activity-based readiness (see readiness.server.ts). Also keeps profiles.career_score in sync.
export const computeReadiness = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const row = await calcReadiness(supabase, userId);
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
