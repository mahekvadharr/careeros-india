import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { REALMS } from "@/lib/journey";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Sparkles, X } from "lucide-react";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

const StoryScene = lazy(() => import("@/components/journey/StoryScene"));

export const Route = createFileRoute("/_authenticated/welcome")({
  head: () => ({ meta: [{ title: "Welcome to Aurania — CareerOS" }] }),
  component: Welcome,
});

const ALLIES = [
  ["The Oracle", "AI Mentor", "Ask anything, anytime. Like a senior who actually replies."],
  ["The Star Chart", "Career GPS", "A semester-by-semester map to your target role."],
  ["Daily Quests", "Weekly Mission", "Small tasks that keep your streak flame alive."],
  ["The Armory", "Resume Analyzer", "Sharpen your resume before the final gates."],
  ["The Seer's Lens", "Skill Gap", "Reveals exactly which skills you still lack."],
  ["Trial of Readiness", "Readiness Score", "Your real readiness score, based on what you actually did."],
];

const CHAPTERS = [
  { kicker: "Prologue", title: "Welcome to Aurania", body: [
    "Between the reels, the group chats and the “just get a job” advice lies Aurania: a land of floating realms where every student starts as the main character.",
    "Far past the last realm stands the Castle of Destiny. That's your dream career. Most people wander around hoping to get there. You're about to get an actual map.",
  ] },
  { kicker: "Chapter I", title: "You're the Main Character", body: [
    "First, build your hero in 3D. Boy or girl, cap or no cap, glasses, beard, hair, fit, all yours.",
    "Then tell the realm who you really are: your semester, your skill level, your confidence, where you honestly stand right now, your dream companies, and the big scary dream. No judgment here. The more real you are, the better your map gets.",
  ] },
  { kicker: "Chapter II", title: "Five Realms Await", body: [
    "Your journey crosses five floating realms. Each one is generated from your own goals, so no two heroes walk the same path.",
  ], realms: true },
  { kicker: "Chapter III", title: "Checkpoints & Seals", body: [
    "Every realm has 3-4 checkpoints: real tasks that build real skills. The last one is a boss fight.",
    "Clear them all to break the seal on the next realm. No skipping ahead, no shortcuts. Each clear earns XP, levels you up from Wanderer toward Legend, and keeps your streak flame alive. Miss a day and the flame resets, so lock in.",
  ] },
  { kicker: "Chapter IV", title: "Your Squad", body: [
    "You're not doing this solo. Every tool in CareerOS is an ally on the quest:",
  ], allies: true },
  { kicker: "Epilogue", title: "Your Arc Starts Now", body: [
    "The gates are open, the bridges are lit, and the Castle of Destiny is waiting.",
    "Forge your hero and take the first step. Future you is already rooting for you.",
  ], final: true },
];

function markSeen(uid?: string) {
  try { if (uid) localStorage.setItem(`careeros_story_seen_${uid}`, "1"); } catch { /* ignore */ }
  supabase.auth.updateUser({ data: { story_seen: true } }).catch(() => {});
}

function Welcome() {
  const nav = useNavigate();
  const [ch, setCh] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const last = CHAPTERS.length - 1;

  useEffect(() => {
    setMounted(true);
    try {
      const c = document.createElement("canvas");
      setWebgl(!!(c.getContext("webgl2") || c.getContext("webgl")));
    } catch { setWebgl(false); }
  }, []);

  const finish = useCallback(async (to: "/persona" | "/journey") => {
    const { data } = await supabase.auth.getSession();
    markSeen(data.session?.user.id);
    nav({ to });
  }, [nav]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setCh((c) => Math.min(last, c + 1));
      if (e.key === "ArrowLeft") setCh((c) => Math.max(0, c - 1));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [last]);

  const c = CHAPTERS[ch];

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-hidden">
      {mounted && webgl && (
        <Suspense fallback={null}>
          <div className="absolute inset-0"><StoryScene chapter={ch} /></div>
        </Suspense>
      )}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-background via-background/20 to-background/40" />

      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <ThemeSwitcher />
        <button onClick={() => finish("/persona")} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground border border-border/60 rounded-full px-3 py-1.5 bg-background/60 backdrop-blur">
          Skip story <X className="h-3 w-3" />
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-5 sm:pb-8 flex justify-center">
        <div key={ch} className="story-in card w-full max-w-2xl p-5 sm:p-7 max-h-[78vh] overflow-y-auto">
          <p className="text-[11px] uppercase tracking-[0.35em] text-gold mb-2 font-rune">{c.kicker}</p>
          <h1 className="font-display text-3xl sm:text-4xl gradient-text glow-text mb-3">{c.title}</h1>
          <div className="rune-divider mb-4" />
          <div className="space-y-3 text-[15px] leading-relaxed text-foreground/90">
            {c.body.map((t) => <p key={t}>{t}</p>)}
          </div>

          {"realms" in c && c.realms && (
            <ol className="mt-4 grid gap-2">
              {REALMS.slice(0, 5).map((r) => (
                <li key={r.no} className="flex items-center gap-3 rounded-xl border border-border/60 px-3 py-2">
                  <span className="h-7 w-7 shrink-0 rounded-full grid place-items-center text-xs font-bold text-background" style={{ background: r.color }}>{r.no}</span>
                  <div>
                    <div className="font-semibold text-sm" style={{ color: r.color }}>{r.name}</div>
                    <div className="text-xs text-muted-foreground">{r.focus}</div>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {"allies" in c && c.allies && (
            <div className="mt-4 grid sm:grid-cols-2 gap-2">
              {ALLIES.map(([name, real, desc]) => (
                <div key={name} className="rounded-xl border border-border/60 px-3 py-2">
                  <div className="text-sm font-semibold text-gold">{name} <span className="text-[10px] text-muted-foreground font-normal">· {real}</span></div>
                  <div className="text-xs text-muted-foreground">{desc}</div>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between mt-6">
            <Button variant="ghost" size="sm" onClick={() => setCh((x) => Math.max(0, x - 1))} disabled={ch === 0}>
              <ArrowLeft className="h-4 w-4 mr-1" />Back
            </Button>
            <div className="flex gap-1.5">
              {CHAPTERS.map((_, i) => (
                <button key={i} aria-label={`Chapter ${i + 1}`} onClick={() => setCh(i)}
                  className={`h-1.5 rounded-full transition-all ${i === ch ? "w-6 bg-primary" : "w-1.5 bg-border"}`} />
              ))}
            </div>
            {c.final ? (
              <Button onClick={() => finish("/persona")} className="shadow-gold"><Sparkles className="h-4 w-4 mr-2" />Forge my hero</Button>
            ) : (
              <Button size="sm" onClick={() => setCh((x) => Math.min(last, x + 1))}>Next<ArrowRight className="h-4 w-4 ml-1" /></Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
