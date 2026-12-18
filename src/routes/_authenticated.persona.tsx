import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getJourney, savePersona, generateRealms } from "@/lib/persona.functions";
import { ARCHETYPES, STAGES, KNOWLEDGE_LABELS, type ArchetypeId } from "@/lib/journey";
import { DEFAULT_AVATAR, normalizeAvatar, type AvatarConfig } from "@/lib/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Sparkles, ArrowLeft, ArrowRight } from "lucide-react";
import { toast } from "sonner";

const AvatarCreator = lazy(() => import("@/components/journey/AvatarCreator"));

export const Route = createFileRoute("/_authenticated/persona")({
  head: () => ({ meta: [{ title: "Create your hero — CareerOS" }] }),
  component: PersonaPage,
});

const split = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean);
const STEPS = ["Your hero", "Who you are", "Where you stand", "Your dreams"];

function PersonaPage() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const getFn = useServerFn(getJourney);
  const saveFn = useServerFn(savePersona);
  const genFn = useServerFn(generateRealms);
  const { data, isLoading } = useQuery({ queryKey: ["journey"], queryFn: () => getFn(), staleTime: 30_000, refetchOnWindowFocus: false });

  const [step, setStep] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [avatar, setAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [heroName, setHeroName] = useState("");
  const [archetype, setArchetype] = useState<ArchetypeId>("builder");
  const [stage, setStage] = useState(STAGES[2]);
  const [semester, setSemester] = useState(3);
  const [knowledge, setKnowledge] = useState(3);
  const [confidence, setConfidence] = useState(5);
  const [standing, setStanding] = useState("");
  const [career, setCareer] = useState("");
  const [companies, setCompanies] = useState("");
  const [ambition, setAmbition] = useState("");
  const [bigDream, setBigDream] = useState("");
  const [goal, setGoal] = useState("");
  const [aims, setAims] = useState("");
  const [reforge, setReforge] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => setMounted(true), []);

  const hasRealms = (data?.realms?.length ?? 0) > 0;

  useEffect(() => {
    if (!data || hydrated) return;
    const p = data.persona;
    const pr = data.profile;
    if (p?.avatar) setAvatar(normalizeAvatar(p.avatar as Record<string, unknown>));
    setHeroName(p?.hero_name ?? pr?.full_name?.split(" ")[0] ?? "");
    if (p?.archetype) setArchetype(p.archetype);
    if (p?.stage) setStage(p.stage);
    setSemester(p?.semester ?? (pr?.year ? pr.year * 2 - 1 : 3));
    setKnowledge(p?.knowledge_level ?? 3);
    setConfidence(p?.confidence_level ?? 5);
    setStanding(p?.standing ?? "");
    setAmbition(p?.ambition ?? "");
    setBigDream(p?.big_dream ?? "");
    setGoal(p?.goal_statement ?? "");
    setAims((p?.aims ?? []).join(", "));
    setCareer(pr?.target_career ?? "");
    setCompanies((pr?.dream_companies ?? []).join(", "));
    setReforge(!(data.realms?.length));
    setHydrated(true);
  }, [data, hydrated]);

  const finish = useMutation({
    mutationFn: async () => {
      await saveFn({
        data: {
          hero_name: heroName || null,
          archetype,
          stage,
          semester,
          knowledge_level: knowledge,
          confidence_level: confidence,
          ambition: ambition || null,
          big_dream: bigDream || null,
          standing: standing || null,
          goal_statement: goal || null,
          aims: split(aims),
          avatar: avatar as unknown as Record<string, string>,
          target_career: career || null,
          dream_companies: split(companies),
        },
      });
      if (reforge) await genFn();
    },
    onSuccess: () => {
      toast.success(reforge ? "Your realms have been forged." : "Hero updated.");
      qc.invalidateQueries({ queryKey: ["journey"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      nav({ to: "/journey" });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Something went wrong"),
  });

  if (isLoading) return <div className="grid place-items-center py-32"><Loader2 className="animate-spin text-gold" /></div>;

  const canNext = step === 3 ? !!career && !!companies : true;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <p className="text-xs uppercase tracking-[0.3em] text-gold mb-2">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
      <h1 className="font-display text-3xl sm:text-4xl gradient-text mb-6">
        {step === 0 ? "Create your hero" : step === 1 ? "Who are you?" : step === 2 ? "Be honest. Where are you at?" : "What are you chasing?"}
      </h1>
      <div className="flex gap-2 mb-8">
        {STEPS.map((_, i) => <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-border"}`} />)}
      </div>

      {step === 0 && (
        mounted ? (
          <Suspense fallback={<div className="h-[420px] grid place-items-center"><Loader2 className="animate-spin text-gold" /></div>}>
            <AvatarCreator value={avatar} onChange={setAvatar} />
          </Suspense>
        ) : null
      )}

      {step === 1 && (
        <div className="max-w-2xl space-y-5">
          <div className="space-y-2">
            <Label>Hero name</Label>
            <Input value={heroName} onChange={(e) => setHeroName(e.target.value)} maxLength={40} placeholder="What should the realm call you?" />
          </div>
          <Label>Archetype</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ARCHETYPES.map((a) => (
              <button key={a.id} type="button" onClick={() => setArchetype(a.id)}
                className={`text-left rounded-xl border p-4 transition ${archetype === a.id ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}>
                <div className="flex items-center gap-2 font-semibold"><span className="h-3 w-3 rounded-full" style={{ background: a.color }} />{a.label}</div>
                <div className="text-sm text-muted-foreground mt-1">{a.blurb}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="max-w-2xl space-y-5">
          <Label>Current stage</Label>
          <Select value={stage} onValueChange={setStage}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
          <Label>Semester: {semester}</Label>
          <Slider min={1} max={8} step={1} value={[semester]} onValueChange={(v) => setSemester(v[0])} />
          <Label>Knowledge level: {KNOWLEDGE_LABELS[knowledge - 1]}</Label>
          <Slider min={1} max={5} step={1} value={[knowledge]} onValueChange={(v) => setKnowledge(v[0])} />
          <Label>Confidence: {confidence}/10</Label>
          <Slider min={1} max={10} step={1} value={[confidence]} onValueChange={(v) => setConfidence(v[0])} />
          <Label>Where do you honestly stand right now?</Label>
          <Textarea value={standing} onChange={(e) => setStanding(e.target.value)} maxLength={400} rows={4} placeholder="e.g. I know basic Python and HTML, built one tiny project, never touched LeetCode, interviews terrify me. (No judgment, this is just your starting point.)" />
        </div>
      )}

      {step === 3 && (
        <div className="max-w-2xl space-y-5">
          <Label>Target career</Label>
          <Input value={career} onChange={(e) => setCareer(e.target.value)} maxLength={120} placeholder="e.g. Backend Engineer, Data Analyst" />
          <Label>Dream companies (comma separated)</Label>
          <Input value={companies} onChange={(e) => setCompanies(e.target.value)} placeholder="Google, Razorpay, Zerodha" />
          <Label>Ambition</Label>
          <Input value={ambition} onChange={(e) => setAmbition(e.target.value)} maxLength={200} placeholder="Where do you want to be in 5 years?" />
          <Label>Your big, scary dream</Label>
          <Textarea value={bigDream} onChange={(e) => setBigDream(e.target.value)} maxLength={300} rows={2} placeholder="The one you'd normally only say to your pillow." />
          <Label>Your goal, in one sentence</Label>
          <Textarea value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={400} rows={2} placeholder="By the end of 6th semester I will..." />
          <Label>Aims (comma separated)</Label>
          <Input value={aims} onChange={(e) => setAims(e.target.value)} placeholder="Crack an internship, ship 2 projects, 200 LeetCode" />
          {hasRealms && (
            <label className="flex items-start gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={reforge} onChange={(e) => setReforge(e.target.checked)} className="mt-1" />
              Reforge my realms from these answers (this resets realm progress)
            </label>
          )}
        </div>
      )}

      <div className="flex items-center justify-between mt-8 max-w-2xl">
        <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}><ArrowLeft className="h-4 w-4 mr-1" />Back</Button>
        {step < 3 ? (
          <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext}>Next<ArrowRight className="h-4 w-4 ml-1" /></Button>
        ) : (
          <Button onClick={() => finish.mutate()} disabled={finish.isPending || !canNext}>
            {finish.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
            {finish.isPending ? "Forging your realms…" : "Enter the realm"}
          </Button>
        )}
      </div>
    </div>
  );
}
