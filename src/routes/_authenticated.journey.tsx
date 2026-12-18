import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getJourney } from "@/lib/persona.functions";
import { toggleWeeklyTask, generateWeeklyTasks } from "@/lib/weekly.functions";
import { ARCHETYPES, levelFromXp } from "@/lib/journey";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Loader2, Flame, Swords, List, Box, Check, Wand2, Sparkles, Castle } from "lucide-react";
import { toast } from "sonner";

const JourneyScene = lazy(() => import("@/components/journey/JourneyScene"));

export const Route = createFileRoute("/_authenticated/journey")({
  head: () => ({ meta: [{ title: "Your Journey — CareerOS" }] }),
  component: JourneyPage,
});

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function JourneyPage() {
  const getFn = useServerFn(getJourney);
  const toggleFn = useServerFn(toggleWeeklyTask);
  const genFn = useServerFn(generateWeeklyTasks);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["journey"], queryFn: () => getFn(), staleTime: 30_000, refetchOnWindowFocus: false });

  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<"3d" | "list">("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    let pref: string | null = null;
    try { pref = localStorage.getItem("journey_mode"); } catch { /* ignore */ }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const weak = (navigator.hardwareConcurrency ?? 8) <= 2;
    if (pref === "list" || !webglOk() || reduced || weak) setMode(pref === "3d" && webglOk() ? "3d" : "list");
    else setMode("3d");
  }, []);

  function switchMode(m: "3d" | "list") {
    setMode(m);
    try { localStorage.setItem("journey_mode", m); } catch { /* ignore */ }
  }

  const gen = useMutation({
    mutationFn: () => genFn(),
    onSuccess: () => { toast.success("New checkpoints appeared on your map."); qc.invalidateQueries({ queryKey: ["journey"] }); qc.invalidateQueries({ queryKey: ["weekly"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const xp = data?.profile?.xp ?? 0;
  const lv = levelFromXp(xp);

  const toggle = useMutation({
    mutationFn: (taskId: string) => toggleFn({ data: { taskId } }),
    onSuccess: (res) => {
      if (res?.xpAwarded) {
        const after = levelFromXp(res.totalXp);
        if (after.level > lv.level) toast.success(`LEVEL UP! You are now a ${after.title} (Lv ${after.level})`, { duration: 6000 });
        else toast.success(`Checkpoint cleared · +${res.xpAwarded} XP`);
      }
      qc.invalidateQueries({ queryKey: ["journey"] });
      qc.invalidateQueries({ queryKey: ["weekly"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const persona = data?.persona;
  const arch = ARCHETYPES.find((a) => a.id === persona?.archetype) ?? ARCHETYPES[0];
  const checkpoints = data?.checkpoints ?? [];
  const done = checkpoints.filter((c) => c.done).length;
  const selected = useMemo(
    () => checkpoints.find((c) => c.id === selectedId) ?? checkpoints.find((c) => !c.done) ?? null,
    [checkpoints, selectedId],
  );

  if (isLoading) return <div className="grid place-items-center py-32"><Loader2 className="animate-spin text-gold" /></div>;

  if (!persona) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <Castle className="h-10 w-10 mx-auto text-gold mb-4" />
        <h1 className="font-display text-3xl gradient-text mb-3">A realm awaits its hero</h1>
        <p className="text-muted-foreground mb-6">Create your persona and your weekly tasks turn into checkpoints on a living map.</p>
        <Button asChild><Link to="/persona"><Sparkles className="h-4 w-4 mr-2" />Create your persona</Link></Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-gold mb-1">{arch.label} · Level {lv.level}</p>
          <h1 className="font-display text-3xl sm:text-4xl gradient-text">{persona.hero_name || "Hero"}, the {lv.title}</h1>
          {persona.goal_statement && <p className="text-muted-foreground mt-2 max-w-xl">{persona.goal_statement}</p>}
        </div>
        <div className="flex items-center gap-2">
          <span className="badge-gold inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm"><Flame className="h-4 w-4" />{data?.profile?.streak_days ?? 0}</span>
          <Button variant="outline" size="sm" asChild><Link to="/persona">Edit persona</Link></Button>
        </div>
      </div>

      <div className="card p-4 mb-5">
        <div className="flex justify-between text-xs text-muted-foreground mb-2">
          <span>{lv.xpIntoLevel} / {lv.xpForNext} XP to Level {lv.level + 1}</span>
          <span>{done}/{checkpoints.length} checkpoints this week</span>
        </div>
        <Progress value={lv.pct} />
      </div>

      {checkpoints.length === 0 ? (
        <div className="card p-8 text-center">
          <Swords className="h-8 w-8 mx-auto text-gold mb-3" />
          <p className="mb-4 text-muted-foreground">No checkpoints yet. Generate this week's quest from your goals.</p>
          <Button onClick={() => gen.mutate()} disabled={gen.isPending}>
            {gen.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Wand2 className="h-4 w-4 mr-2" />}Generate checkpoints
          </Button>
        </div>
      ) : (
        <>
          <div className="flex justify-end gap-2 mb-3">
            <Button size="sm" variant={mode === "3d" ? "default" : "outline"} onClick={() => switchMode("3d")}><Box className="h-4 w-4 mr-1" />Map</Button>
            <Button size="sm" variant={mode === "list" ? "default" : "outline"} onClick={() => switchMode("list")}><List className="h-4 w-4 mr-1" />Quest list</Button>
          </div>

          {mode === "3d" && mounted && (
            <div className="card overflow-hidden mb-5 h-[52vh] min-h-[320px] relative">
              <Suspense fallback={<div className="h-full grid place-items-center"><Loader2 className="animate-spin text-gold" /></div>}>
                <JourneyScene checkpoints={checkpoints} accent={arch.color} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
              </Suspense>
              <p className="absolute bottom-2 left-3 text-[11px] text-muted-foreground pointer-events-none">Drag to look around · tap a crystal</p>
            </div>
          )}

          {selected && (
            <div className="card card-glow card-glow-gold p-5 mb-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-gold mb-1">{selected.done ? "Cleared" : "Current checkpoint"}</p>
                  <h3 className="font-semibold text-lg">{selected.title}</h3>
                  {selected.detail && <p className="text-sm text-muted-foreground mt-1">{selected.detail}</p>}
                </div>
                <Button onClick={() => toggle.mutate(selected.id)} disabled={toggle.isPending} variant={selected.done ? "outline" : "default"}>
                  {toggle.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : selected.done ? "Undo" : "Clear checkpoint (+25 XP)"}
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {checkpoints.map((c, i) => (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left card p-3 flex items-center gap-3 ${selected?.id === c.id ? "border-primary" : ""}`}
              >
                <span className={`h-7 w-7 shrink-0 rounded-full grid place-items-center text-xs ${c.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                  {c.done ? <Check className="h-4 w-4" /> : i + 1}
                </span>
                <span className={c.done ? "line-through text-muted-foreground" : ""}>{c.title}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {(data?.semesters?.length ?? 0) > 0 && (
        <div className="mt-8">
          <p className="text-xs uppercase tracking-[0.3em] text-gold mb-3">Realms ahead</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data!.semesters.map((s) => (
              <div key={s.semester} className="card p-4">
                <div className="text-xs text-muted-foreground">Semester {s.semester}</div>
                <div className="font-semibold">{s.title}</div>
                <div className="text-sm text-muted-foreground">{s.focus}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
