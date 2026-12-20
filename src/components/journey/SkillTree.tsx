import { Check, Lock } from "lucide-react";
import { REALMS, type Realm } from "@/lib/journey";
import { playSfx } from "@/lib/sfx";

// A branch per realm; nodes are its checkpoints; a node unlocks when everything before it is done.
export default function SkillTree({ realms, currentNo, onPick }: { realms: Realm[]; currentNo: number; onPick: (no: number) => void }) {
  let prevAllDone = true;
  return (
    <div className="space-y-3">
      {REALMS.map((meta) => {
        const r = realms.find((x) => x.level_no === meta.no);
        const unlockedRealm = prevAllDone && !!r;
        const nodes = r?.checkpoints ?? [];
        const firstOpen = nodes.findIndex((c) => !c.done);
        prevAllDone = !!r && nodes.length > 0 && nodes.every((c) => c.done);
        return (
          <button key={meta.no} onClick={() => { playSfx("click"); onPick(meta.no); }} className={`w-full text-left rounded-2xl border p-3 transition-colors hover:border-primary/60 ${meta.no === currentNo ? "border-primary/60" : "border-border"} ${unlockedRealm ? "" : "opacity-55"}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold" style={{ color: unlockedRealm ? meta.color : undefined }}>{meta.purpose}</span>
              <span className="text-[10px] text-muted-foreground">{nodes.filter((c) => c.done).length}/{nodes.length || "?"}</span>
            </div>
            <div className="flex items-center">
              {(nodes.length ? nodes : [null, null, null]).map((c, i) => {
                const done = !!c?.done;
                const open = unlockedRealm && i === firstOpen;
                return (
                  <div key={i} className="flex items-center flex-1 last:flex-none" title={c?.title}>
                    <span className={`h-7 w-7 rounded-full grid place-items-center text-[10px] border-2 ${done ? "bg-primary text-primary-foreground border-primary" : open ? "border-primary animate-pulse" : "border-border text-muted-foreground"}`} style={done ? { background: meta.color, borderColor: meta.color } : undefined}>
                      {done ? <Check className="h-3.5 w-3.5" /> : open ? i + 1 : <Lock className="h-3 w-3" />}
                    </span>
                    {i < (nodes.length || 3) - 1 && <span className="h-0.5 flex-1 mx-1" style={{ background: done ? meta.color : "var(--border)" }} />}
                  </div>
                );
              })}
            </div>
          </button>
        );
      })}
    </div>
  );
}
