import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getJourney, savePersona } from "@/lib/persona.functions";
import { ARCHETYPES, STAGES, KNOWLEDGE_LABELS, type ArchetypeId } from "@/lib/journey";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/persona")({
  head: () => ({ meta: [{ title: "Your Persona — CareerOS" }] }),
  component: PersonaPage,
});

const split = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean);

function PersonaPage() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const getFn = useServerFn(getJourney);
  const saveFn = useServerFn(savePersona);
  const { data, isLoading } = useQuery({ queryKey: ["journey"], queryFn: () => getFn(), staleTime: 60_000, refetchOnWindowFocus: false });

  const [heroName, setHeroName] = useState("");
  const [archetype, setArchetype] = useState<ArchetypeId>("builder");
  const [stage, setStage] = useState(STAGES[2]);
  const [semester, setSemester] = useState(3);
  const [knowledge, setKnowledge] = useState(3);
  const [ambition, setAmbition] = useState("");
  const [goal, setGoal] = useState("");
  const [aims, setAims] = useState("");
  const [career, setCareer] = useState("");
  const [companies, setCompanies] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!data || hydrated) return;
    const p = data.persona;
    const pr = data.profile;
    setHeroName(p?.hero_name ?? pr?.full_name?.split(" ")[0] ?? "");
    if (p?.archetype) setArchetype(p.archetype);
    if (p?.stage) setStage(p.stage);
    setSemester(p?.semester ?? (pr?.year ? pr.year * 2 - 1 : 3));
    setKnowledge(p?.knowledge_level ?? 3);
    setAmbition(p?.ambition ?? "");
    setGoal(p?.goal_statement ?? "");
    setAims((p?.aims ?? []).join(", "));
    setCareer(pr?.target_career ?? "");
    setCompanies((pr?.dream_companies ?? []).join(", "));
    setHydrated(true);
  }, [data, hydrated]);

  const save = useMutation({
    mutationFn: () =>
      saveFn({
        data: {
          hero_name: heroName || null,
          archetype,
          stage,
          semester,
          knowledge_level: knowledge,
          ambition: ambition || null,
          goal_statement: goal || null,
          aims: split(aims),
          accent: ARCHETYPES.find((a) => a.id === archetype)?.id ?? "builder",
          target_career: career || null,
          dream_companies: split(companies),
        },
      }),
    onSuccess: () => {
      toast.success("Persona saved. Your journey awaits.");
      qc.invalidateQueries({ queryKey: ["journey"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      nav({ to: "/journey" });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });

  if (isLoading) return <div className="grid place-items-center py-32"><Loader2 className="animate-spin text-gold" /></div>;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <p className="text-xs uppercase tracking-[0.3em] text-gold mb-2">Your Persona</p>
      <h1 className="font-display text-3xl sm:text-4xl gradient-text mb-2">Who are you becoming?</h1>
      <p className="text-muted-foreground mb-8">Define your hero. Your tasks become checkpoints on the map, and every one you clear levels them up.</p>

      <div className="space-y-6">
        <section className="card p-5 sm:p-6 space-y-4">
          <Label>Hero name</Label>
          <Input value={heroName} onChange={(e) => setHeroName(e.target.value)} maxLength={40} placeholder="What should the realm call you?" />
          <Label>Archetype</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ARCHETYPES.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setArchetype(a.id)}
                className={`text-left rounded-xl border p-4 transition ${archetype === a.id ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  <span className="h-3 w-3 rounded-full" style={{ background: a.color }} />
                  {a.label}
                </div>
                <div className="text-sm text-muted-foreground mt-1">{a.blurb}</div>
              </button>
            ))}
          </div>
        </section>

        <section className="card p-5 sm:p-6 space-y-4">
          <Label>Current stage</Label>
          <Select value={stage} onValueChange={setStage}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
          <Label>Semester: {semester}</Label>
          <Slider min={1} max={8} step={1} value={[semester]} onValueChange={(v) => setSemester(v[0])} />
          <Label>Knowledge level: {KNOWLEDGE_LABELS[knowledge - 1]}</Label>
          <Slider min={1} max={5} step={1} value={[knowledge]} onValueChange={(v) => setKnowledge(v[0])} />
        </section>

        <section className="card p-5 sm:p-6 space-y-4">
          <Label>Target career</Label>
          <Input value={career} onChange={(e) => setCareer(e.target.value)} maxLength={120} placeholder="e.g. Backend Engineer, Data Analyst" />
          <Label>Dream companies (comma separated)</Label>
          <Input value={companies} onChange={(e) => setCompanies(e.target.value)} placeholder="Google, Razorpay, Zerodha" />
          <Label>Ambition</Label>
          <Input value={ambition} onChange={(e) => setAmbition(e.target.value)} maxLength={200} placeholder="The big, scary dream" />
          <Label>Your goal in one sentence</Label>
          <Textarea value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={400} rows={3} placeholder="By the end of 6th semester I will..." />
          <Label>Aims (comma separated)</Label>
          <Input value={aims} onChange={(e) => setAims(e.target.value)} placeholder="Crack an internship, ship 2 projects, 200 LeetCode" />
        </section>

        <Button onClick={() => save.mutate()} disabled={save.isPending} className="w-full sm:w-auto">
          {save.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
          Begin the journey
        </Button>
      </div>
    </div>
  );
}
