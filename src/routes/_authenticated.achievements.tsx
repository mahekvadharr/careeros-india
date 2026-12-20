import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getJourney } from "@/lib/persona.functions";
import { levelFromXp } from "@/lib/journey";
import { computeAchievements } from "@/lib/achievements";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/achievements")({
  head: () => ({ meta: [{ title: "Achievements — CareerOS" }] }),
  component: Achievements,
});

function Achievements() {
  const getFn = useServerFn(getJourney);
  const { data, isLoading } = useQuery({ queryKey: ["journey"], queryFn: () => getFn(), staleTime: 15_000, refetchOnWindowFocus: false });
  if (isLoading) return <div className="grid place-items-center py-24"><Loader2 className="animate-spin text-gold" /></div>;
  const list = computeAchievements({ realms: data?.realms ?? [], xp: data?.profile?.xp ?? 0, level: levelFromXp(data?.profile?.xp ?? 0).level, streak: data?.profile?.streak_days ?? 0, hasPersona: !!data?.persona });
  const n = list.filter((a) => a.done).length;
  return (
    <div className="p-5 sm:p-7">
      <p className="text-[11px] uppercase tracking-[0.25em] text-gold mb-1">Hall of Records</p>
      <h1 className="font-display text-2xl gradient-text mb-1">Achievements</h1>
      <p className="text-sm text-muted-foreground mb-5">{n} of {list.length} earned. Each one comes from real work you did, not from logging in.</p>
      <div className="grid sm:grid-cols-2 gap-3">
        {list.map((a) => (
          <div key={a.id} className={`card p-4 flex gap-3 items-start ${a.done ? "border-primary/50" : "opacity-60"}`}>
            <span className={`text-3xl ${a.done ? "" : "grayscale"}`}>{a.icon}</span>
            <div>
              <p className="font-semibold text-sm">{a.name}</p>
              <p className="text-xs text-muted-foreground">{a.desc}</p>
              {!a.done && a.progress && <p className="text-[11px] text-gold mt-1">{a.progress}</p>}
              {a.done && <p className="text-[11px] text-primary mt-1">Earned</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
