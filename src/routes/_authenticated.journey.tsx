import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getJourney, generateRealms, generateActTwo, clearCheckpoint } from "@/lib/persona.functions";
import { REALMS, levelFromXp, realmState } from "@/lib/journey";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Loader2, Check, Lock, Sparkles, Castle, Swords, ExternalLink, Skull, Crown } from "lucide-react";
import { toast } from "sonner";
import { celebrate } from "@/components/world/Effects";
import { playSfx } from "@/lib/sfx";
import { useWorldUi } from "@/components/world/WorldUi";
import SkillTree from "@/components/journey/SkillTree";
import { shareHeroCard } from "@/lib/herocard";
import { Share2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/journey")({
  head: () => ({ meta: [{ title: "Your Journey — CareerOS" }] }),
  component: JourneyPage,
});

function JourneyPage() {
  const getFn = useServerFn(getJourney);
  const genFn = useServerFn(generateRealms);
  const act2Fn = useServerFn(generateActTwo);
  const clearFn = useServerFn(clearCheckpoint);
  const qc = useQueryClient();
  const { selectedNo, setSelectedNo } = useWorldUi();
  const [view, setView] = useState<"map" | "tree">("map");
  const [proofFor, setProofFor] = useState<string | null>(null);
  const [proofUrl, setProofUrl] = useState("");
  const { data, isLoading } = useQuery({ queryKey: ["journey"], queryFn: () => getFn(), staleTime: 15_000, refetchOnWindowFocus: false });

  const persona = data?.persona;
  const realms = data?.realms ?? [];
  const { currentNo, allCleared, generated, act1Done } = realmState(realms);
  const lv = levelFromXp(data?.profile?.xp ?? 0);
  const shownNo = selectedNo ?? Math.min(currentNo, Math.max(generated, 1));
  const shown = useMemo(() => realms.find((r) => r.level_no === shownNo), [realms, shownNo]);
  const shownMeta = REALMS.find((r) => r.no === shownNo);
  const shownLocked = !!shown && shownNo > currentNo;
  const totalCp = realms.reduce((s, r) => s + r.checkpoints.length, 0);
  const doneCp = realms.reduce((s, r) => s + r.checkpoints.filter((c) => c.done).length, 0);

  const gen = useMutation({
    mutationFn: () => genFn(),
    onSuccess: () => { playSfx("realm"); celebrate("realm"); toast.success("Your realms have been forged."); qc.invalidateQueries({ queryKey: ["journey"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const act2 = useMutation({
    mutationFn: () => act2Fn(),
    onSuccess: () => { playSfx("level"); celebrate("level"); toast.success("Act II unlocked. Five new realms rise from the sea."); setSelectedNo(6); qc.invalidateQueries({ queryKey: ["journey"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const clear = useMutation({
    mutationFn: (v: { id: string; proof?: string }) => clearFn({ data: { checkpointId: v.id, proof: v.proof || undefined } }),
    onSuccess: (res) => {
      if (res.alreadyDone) return;
      setProofFor(null); setProofUrl("");
      const after = levelFromXp(res.totalXp ?? 0);
      if (res.realmCleared) { playSfx("realm"); celebrate("realm"); toast.success(`REALM CLEARED! +${res.xpAwarded} XP. The next one is unsealed.`, { duration: 7000 }); }
      else if (after.level > lv.level) { playSfx("level"); celebrate("level"); toast.success(`LEVEL UP! ${after.title} (Lv ${after.level})`, { duration: 6000 }); }
      else { playSfx("clear"); celebrate("clear"); toast.success(`${res.boss ? "Boss defeated" : "Checkpoint cleared"} · +${res.xpAwarded} XP`); }
      qc.invalidateQueries({ queryKey: ["journey"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  if (isLoading) return <div className="grid place-items-center py-24"><Loader2 className="animate-spin text-gold" /></div>;

  if (!persona) {
    return (
      <div className="p-6 text-center">
        <Castle className="h-9 w-9 mx-auto text-gold mb-3" />
        <h1 className="font-display text-2xl gradient-text mb-2">A realm awaits its hero</h1>
        <p className="text-sm text-muted-foreground mb-5">Create your character and define your dreams. Every checkpoint you clear unlocks the next realm.</p>
        <Button asChild><Link to="/persona"><Sparkles className="h-4 w-4 mr-2" />Create your hero</Link></Button>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-5">
      <p className="text-[11px] uppercase tracking-[0.25em] text-gold mb-1">Lv {lv.level} · {lv.title}</p>
      <h1 className="font-display text-2xl gradient-text mb-1">{(data?.profile?.dream_companies?.[0] as string | undefined) ? `Your journey to ${data?.profile?.dream_companies?.[0]}` : `${persona.hero_name || "Hero"}'s Journey`}</h1>
      <div className="flex gap-2 mb-3">
        <button className={`text-xs px-3 py-1 rounded-full border ${view === "map" ? "border-primary text-primary" : "border-border text-muted-foreground"}`} onClick={() => setView("map")}>Realms</button>
        <button className={`text-xs px-3 py-1 rounded-full border ${view === "tree" ? "border-primary text-primary" : "border-border text-muted-foreground"}`} onClick={() => setView("tree")}>Skill tree</button>
        <button className="text-xs px-3 py-1 rounded-full border border-border text-muted-foreground ml-auto inline-flex items-center gap-1" onClick={() => shareHeroCard({ name: persona.hero_name || "Hero", title: lv.title, level: lv.level, xp: data?.profile?.xp ?? 0, pct: lv.pct, realm: REALMS.find((r) => r.no === shownNo)?.name ?? "", realmColor: REALMS.find((r) => r.no === shownNo)?.color ?? "#6fcf97", dream: (data?.profile?.dream_companies?.[0] as string) ?? "", done: doneCp, total: totalCp, streak: data?.profile?.streak_days ?? 0, archetype: persona.archetype })}><Share2 className="h-3 w-3" />Hero card</button>
      </div>
      <div className="mb-1 flex justify-between text-[11px] text-muted-foreground"><span>{lv.xpIntoLevel}/{lv.xpForNext} XP</span><span>{doneCp}/{totalCp} checkpoints</span></div>
      <Progress value={lv.pct} className="mb-4" />

      {generated === 0 ? (
        <div className="card p-6 text-center">
          <Swords className="h-8 w-8 mx-auto text-gold mb-2" />
          <p className="mb-4 text-sm text-muted-foreground">Your hero is ready. Let the oracle forge your first five realms from your goals.</p>
          <Button onClick={() => gen.mutate()} disabled={gen.isPending}>
            {gen.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
            {gen.isPending ? "Drawing your map…" : "Forge my realms"}
          </Button>
        </div>
      ) : (
        <>
          {view === "tree" ? <SkillTree realms={realms} currentNo={currentNo} onPick={(n) => { setSelectedNo(n); setView("map"); }} /> : [1, 2].map((act) => (
            <div key={act} className="mb-3">
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1.5">Act {act === 1 ? "I · Get hired" : "II · Become legendary"}</p>
              <div className="grid grid-cols-5 gap-1.5">
                {REALMS.filter((r) => r.act === act).map((r) => {
                  const rl = realms.find((x) => x.level_no === r.no);
                  const cleared = !!rl && rl.checkpoints.every((c) => c.done);
                  const locked = !rl || r.no > currentNo;
                  return (
                    <button key={r.no} onClick={() => { playSfx("click"); setSelectedNo(r.no); }} title={r.name}
                      className={`aspect-square rounded-xl border text-sm font-bold grid place-items-center transition-transform hover:scale-110 ${shownNo === r.no ? "border-primary ring-2 ring-primary/40" : "border-border"} ${locked ? "opacity-50" : ""}`}
                      style={{ color: locked ? undefined : r.color, background: cleared ? `${r.color}22` : undefined }}>
                      {cleared ? <Check className="h-4 w-4" /> : locked ? <Lock className="h-3.5 w-3.5" /> : r.no}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {act1Done && generated < REALMS.length && (
            <div className="rounded-2xl border border-primary/40 bg-primary/10 p-4 mb-3 text-center">
              <Crown className="h-6 w-6 mx-auto text-gold mb-1" />
              <p className="text-sm font-semibold mb-1">Act I complete. You got there.</p>
              <p className="text-xs text-muted-foreground mb-3">Five more realms wait beyond the offer: first 90 days, craft, mentors, legacy.</p>
              <Button size="sm" onClick={() => act2.mutate()} disabled={act2.isPending}>
                {act2.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}Unlock Act II
              </Button>
            </div>
          )}

          {shown && shownMeta ? (
            <div className="card p-4">
              <p className="text-[11px] uppercase tracking-wider mb-0.5" style={{ color: shownMeta.color }}>Realm {shownNo} of {REALMS.length}</p>
              <h2 className="font-display text-xl mb-0.5">{shownMeta.name}</h2>
              <p className="text-[11px] text-muted-foreground mb-2">{shownMeta.purpose}: {shownMeta.focus}</p>
              {shown.story && <p className="text-xs text-muted-foreground italic mb-3">{shown.story}</p>}
              {shownLocked && <p className="text-xs text-gold mb-2 flex items-center gap-1"><Lock className="h-3 w-3" />Clear the previous realm to break the seal.</p>}
              <div className="space-y-2">
                {shown.checkpoints.map((c, i) => (
                  <div key={c.id} className={`rounded-xl border p-3 ${c.done ? "border-primary/40 bg-primary/5" : "border-border"} ${shownLocked ? "opacity-50" : ""}`}>
                    <div className="flex items-start gap-2.5">
                      <span className={`mt-0.5 h-6 w-6 shrink-0 rounded-full grid place-items-center text-[11px] ${c.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                        {c.done ? <Check className="h-3.5 w-3.5" /> : c.boss ? <Skull className="h-3.5 w-3.5" /> : i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium ${c.done ? "line-through text-muted-foreground" : ""}`}>
                          {c.boss && <span className="text-[10px] mr-1.5 px-1.5 py-0.5 rounded-full bg-destructive/20 text-destructive">BOSS</span>}{c.title}
                        </div>
                        {c.detail && <p className="text-xs text-muted-foreground mt-1">{c.detail}</p>}
                        {c.resources && (c.resources.learn || c.resources.practice || c.resources.youtube) && (
                          <div className="flex flex-wrap gap-3 mt-1.5 text-[11px]">
                            {c.resources.learn && <a className="text-gold inline-flex items-center gap-1 hover:underline" href={c.resources.learn} target="_blank" rel="noreferrer">Learn <ExternalLink className="h-3 w-3" /></a>}
                            {c.resources.practice && <a className="text-gold inline-flex items-center gap-1 hover:underline" href={c.resources.practice} target="_blank" rel="noreferrer">Practice <ExternalLink className="h-3 w-3" /></a>}
                            {c.resources.youtube && <a className="text-gold inline-flex items-center gap-1 hover:underline" href={c.resources.youtube} target="_blank" rel="noreferrer">Watch <ExternalLink className="h-3 w-3" /></a>}
                          </div>
                        )}
                      </div>
                      {!c.done && !shownLocked && proofFor !== c.id && (
                        <Button size="sm" onClick={() => (c.boss ? (setProofFor(c.id), setProofUrl("")) : clear.mutate({ id: c.id }))} disabled={clear.isPending}>
                          {clear.isPending && clear.variables?.id === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : c.boss ? "Submit proof" : "Clear"}
                        </Button>
                      )}
                    </div>
                    {c.done && c.proof && (
                      <a href={c.proof} target="_blank" rel="noreferrer" className="mt-2 ml-8 inline-flex items-center gap-1 text-[11px] text-gold hover:underline"><ExternalLink className="h-3 w-3" />Proof submitted</a>
                    )}
                    {proofFor === c.id && !c.done && (
                      <div className="mt-3 ml-8 space-y-2">
                        <p className="text-[11px] text-muted-foreground">Paste a link to your work: a GitHub repo, live site, LinkedIn post, certificate or profile page. Each link can be used once.</p>
                        <input value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} placeholder="https://github.com/you/your-project" className="w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none focus:border-primary" />
                        <div className="flex gap-2">
                          <Button size="sm" disabled={clear.isPending || proofUrl.length < 10} onClick={() => clear.mutate({ id: c.id, proof: proofUrl })}>
                            {clear.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Defeat boss"}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setProofFor(null)}>Cancel</Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-4">{shownMeta ? `${shownMeta.name} isn't forged yet.` : "Pick a realm."}</p>
          )}

          {allCleared && generated >= REALMS.length && (
            <div className="card p-5 mt-3 text-center">
              <Crown className="h-7 w-7 mx-auto text-gold mb-1" />
              <h3 className="font-display text-lg">Summit of Legends reached.</h3>
              <p className="text-xs text-muted-foreground mb-2">Every realm cleared. Set a bigger dream and forge a new map.</p>
              <Button asChild variant="outline" size="sm"><Link to="/persona">Reforge my journey</Link></Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
