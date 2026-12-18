import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getJourney, generateRealms, clearCheckpoint } from "@/lib/persona.functions";
import { REALMS, ARCHETYPES, levelFromXp, realmState } from "@/lib/journey";
import { normalizeAvatar } from "@/lib/avatar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Loader2, Flame, List, Box, Check, Lock, Sparkles, Castle, Swords, ExternalLink, Skull } from "lucide-react";
import { toast } from "sonner";

const WorldScene = lazy(() => import("@/components/journey/WorldScene"));

export const Route = createFileRoute("/_authenticated/journey")({
  head: () => ({ meta: [{ title: "Your Journey — CareerOS" }] }),
  component: JourneyPage,
});

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

function JourneyPage() {
  const getFn = useServerFn(getJourney);
  const genFn = useServerFn(generateRealms);
  const clearFn = useServerFn(clearCheckpoint);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["journey"], queryFn: () => getFn(), staleTime: 15_000, refetchOnWindowFocus: false });

  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<"3d" | "list">("list");
  const [selectedNo, setSelectedNo] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
    let pref: string | null = null;
    try { pref = localStorage.getItem("journey_mode"); } catch { /* ignore */ }
    const ok = webglOk();
    if (!ok) setMode("list");
    else if (pref === "list") setMode("list");
    else setMode("3d");
  }, []);

  function switchMode(m: "3d" | "list") {
    setMode(m);
    try { localStorage.setItem("journey_mode", m); } catch { /* ignore */ }
  }

  const persona = data?.persona;
  const realms = data?.realms ?? [];
  const avatar = normalizeAvatar(persona?.avatar as Record<string, unknown> | undefined);
  const { currentNo, allCleared } = realmState(realms);
  const xp = data?.profile?.xp ?? 0;
  const lv = levelFromXp(xp);
  const arch = ARCHETYPES.find((a) => a.id === persona?.archetype) ?? ARCHETYPES[0];

  const gen = useMutation({
    mutationFn: () => genFn(),
    onSuccess: () => { toast.success("Your realms have been forged."); qc.invalidateQueries({ queryKey: ["journey"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const clear = useMutation({
    mutationFn: (id: string) => clearFn({ data: { checkpointId: id } }),
    onSuccess: (res) => {
      if (res.alreadyDone) return;
      const after = levelFromXp(res.totalXp ?? 0);
      if (res.realmCleared) toast.success(`REALM CLEARED! +${res.xpAwarded} XP. Next realm unsealed, you're cooking.`, { duration: 7000 });
      else if (after.level > lv.level) toast.success(`LEVEL UP! You're now a ${after.title} (Lv ${after.level})`, { duration: 6000 });
      else toast.success(`${res.boss ? "Boss defeated" : "Checkpoint cleared"} · +${res.xpAwarded} XP`);
      qc.invalidateQueries({ queryKey: ["journey"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const shownNo = selectedNo ?? Math.min(currentNo, REALMS.length);
  const shown = useMemo(() => realms.find((r) => r.level_no === shownNo), [realms, shownNo]);
  const shownMeta = REALMS.find((r) => r.no === shownNo);
  const shownLocked = !!shown && shownNo > currentNo && !allCleared;

  if (isLoading) return <div className="grid place-items-center py-32"><Loader2 className="animate-spin text-gold" /></div>;

  if (!persona) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <Castle className="h-10 w-10 mx-auto text-gold mb-4" />
        <h1 className="font-display text-3xl gradient-text mb-3">A realm awaits its hero</h1>
        <p className="text-muted-foreground mb-6">Create your character, define your dreams, and enter a 3D world where every checkpoint unlocks the next realm.</p>
        <Button asChild><Link to="/persona"><Sparkles className="h-4 w-4 mr-2" />Create your hero</Link></Button>
      </div>
    );
  }

  const totalCp = realms.reduce((s, r) => s + r.checkpoints.length, 0);
  const doneCp = realms.reduce((s, r) => s + r.checkpoints.filter((c) => c.done).length, 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-gold mb-1">{arch.label} · Level {lv.level}</p>
          <h1 className="font-display text-3xl sm:text-4xl gradient-text">{persona.hero_name || "Hero"}, the {lv.title}</h1>
          {persona.big_dream && <p className="text-muted-foreground mt-2 max-w-xl italic">“{persona.big_dream}”</p>}
        </div>
        <div className="flex items-center gap-2">
          <span className="badge-gold inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm"><Flame className="h-4 w-4" />{data?.profile?.streak_days ?? 0}</span>
          <Button variant="outline" size="sm" asChild><Link to="/persona">Edit hero</Link></Button>
        </div>
      </div>

      <div className="card p-4 mb-5">
        <div className="flex justify-between text-xs text-muted-foreground mb-2">
          <span>{lv.xpIntoLevel} / {lv.xpForNext} XP to Level {lv.level + 1}</span>
          <span>{doneCp}/{totalCp} checkpoints cleared</span>
        </div>
        <Progress value={lv.pct} />
      </div>

      {realms.length === 0 ? (
        <div className="card p-10 text-center">
          <Swords className="h-9 w-9 mx-auto text-gold mb-3" />
          <p className="mb-4 text-muted-foreground">Your hero is ready. Now let's forge the five realms of your journey from your goals.</p>
          <Button onClick={() => gen.mutate()} disabled={gen.isPending}>
            {gen.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
            {gen.isPending ? "The oracle is drawing your map…" : "Forge my realms"}
          </Button>
        </div>
      ) : (
        <>
          <div className="flex justify-end gap-2 mb-3">
            <Button size="sm" variant={mode === "3d" ? "default" : "outline"} onClick={() => switchMode("3d")}><Box className="h-4 w-4 mr-1" />World</Button>
            <Button size="sm" variant={mode === "list" ? "default" : "outline"} onClick={() => switchMode("list")}><List className="h-4 w-4 mr-1" />List</Button>
          </div>

          {mode === "3d" && mounted && (
            <div className="card overflow-hidden mb-5 h-[56vh] min-h-[340px] relative">
              <Suspense fallback={<div className="h-full grid place-items-center"><Loader2 className="animate-spin text-gold" /></div>}>
                <WorldScene realms={realms} currentNo={currentNo} allCleared={allCleared} avatar={avatar} selectedNo={shownNo} onSelect={setSelectedNo} />
              </Suspense>
              <p className="absolute bottom-2 left-3 text-[11px] text-muted-foreground pointer-events-none">Drag to look around · tap an island</p>
            </div>
          )}

          {mode === "list" && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-5">
              {REALMS.map((r) => {
                const rl = realms.find((x) => x.level_no === r.no);
                const cleared = !!rl && rl.checkpoints.every((c) => c.done);
                const locked = r.no > currentNo && !allCleared;
                return (
                  <button key={r.no} onClick={() => setSelectedNo(r.no)}
                    className={`card p-3 text-left ${shownNo === r.no ? "border-primary" : ""} ${locked ? "opacity-60" : ""}`}>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">{locked ? <Lock className="h-3 w-3" /> : cleared ? <Check className="h-3 w-3 text-gold" /> : null}Realm {r.no}</div>
                    <div className="font-semibold text-sm leading-tight" style={{ color: locked ? undefined : r.color }}>{r.name}</div>
                  </button>
                );
              })}
            </div>
          )}

          {shown && shownMeta && (
            <div className="card card-glow card-glow-gold p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3 mb-1">
                <div>
                  <p className="text-xs uppercase tracking-wider mb-1" style={{ color: shownMeta.color }}>Realm {shownNo} of 5</p>
                  <h2 className="font-display text-2xl">{shown.title}</h2>
                </div>
                {shownLocked && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground border border-border rounded-full px-3 py-1"><Lock className="h-3 w-3" />Sealed</span>}
              </div>
              {shown.story && <p className="text-muted-foreground mb-4 italic">{shown.story}</p>}
              {shownLocked && <p className="text-sm text-gold mb-3">Clear every checkpoint in the previous realm to break the seal.</p>}

              <div className="space-y-2">
                {shown.checkpoints.map((c, i) => (
                  <div key={c.id} className={`rounded-xl border p-3 sm:p-4 ${c.done ? "border-primary/40 bg-primary/5" : "border-border"} ${shownLocked ? "opacity-50" : ""}`}>
                    <div className="flex items-start gap-3">
                      <span className={`mt-0.5 h-7 w-7 shrink-0 rounded-full grid place-items-center text-xs ${c.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                        {c.done ? <Check className="h-4 w-4" /> : c.boss ? <Skull className="h-4 w-4" /> : i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className={`font-medium ${c.done ? "line-through text-muted-foreground" : ""}`}>
                          {c.boss && <span className="text-xs mr-2 px-2 py-0.5 rounded-full bg-destructive/20 text-destructive align-middle">BOSS</span>}
                          {c.title}
                        </div>
                        {c.detail && <p className="text-sm text-muted-foreground mt-1">{c.detail}</p>}
                        {c.resources && (c.resources.learn || c.resources.practice || c.resources.youtube) && (
                          <div className="flex flex-wrap gap-3 mt-2 text-xs">
                            {c.resources.learn && <a className="text-gold inline-flex items-center gap-1 hover:underline" href={c.resources.learn} target="_blank" rel="noreferrer">Learn <ExternalLink className="h-3 w-3" /></a>}
                            {c.resources.practice && <a className="text-gold inline-flex items-center gap-1 hover:underline" href={c.resources.practice} target="_blank" rel="noreferrer">Practice <ExternalLink className="h-3 w-3" /></a>}
                            {c.resources.youtube && <a className="text-gold inline-flex items-center gap-1 hover:underline" href={c.resources.youtube} target="_blank" rel="noreferrer">Watch <ExternalLink className="h-3 w-3" /></a>}
                          </div>
                        )}
                      </div>
                      {!c.done && !shownLocked && (
                        <Button size="sm" onClick={() => clear.mutate(c.id)} disabled={clear.isPending}>
                          {clear.isPending && clear.variables === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Clear"}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {allCleared && (
            <div className="card p-6 mt-5 text-center">
              <Castle className="h-8 w-8 mx-auto text-gold mb-2" />
              <h3 className="font-display text-xl mb-1">You reached the Castle of Destiny.</h3>
              <p className="text-muted-foreground text-sm mb-3">Every realm is cleared. Set a bigger dream and forge a new map.</p>
              <Button asChild variant="outline"><Link to="/persona">Reforge my journey</Link></Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
