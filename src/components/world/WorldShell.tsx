import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Compass, Flame, Home, Loader2, LogOut, Map as MapIcon, Scroll, Sparkles, Volume2, VolumeX, X, Swords, Settings, BookOpen, CreditCard } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getJourney } from "@/lib/persona.functions";
import { levelFromXp, realmState, REALMS } from "@/lib/journey";
import { normalizeAvatar } from "@/lib/avatar";
import { focusForPath, LANDMARKS, landmarkForPath } from "@/lib/world";
import { isMuted, playSfx, setMuted } from "@/lib/sfx";
import { startAutoTheme } from "@/lib/theme";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { WorldUi, webglOk } from "./WorldUi";
import { oracleSays } from "@/lib/achievements";
import { shareHeroCard } from "@/lib/herocard";

const AuraniaWorld = lazy(() => import("./AuraniaWorld"));

export default function WorldShell({ profile }: { profile?: { full_name?: string | null; target_career?: string | null } | null }) {
  const nav = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const getFn = useServerFn(getJourney);
  const { data } = useQuery({ queryKey: ["journey"], queryFn: () => getFn(), staleTime: 15_000, refetchOnWindowFocus: false });
  const [selectedNo, setSelectedNo] = useState<number | null>(null);
  const [worldOn, setWorldOn] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [muted, setM] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const weak = (navigator.hardwareConcurrency ?? 4) <= 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setWorldOn(webglOk() && !weak);
    setM(isMuted());
    return startAutoTheme();
  }, []);
  useEffect(() => { setMapOpen(false); setMenu(false); }, [pathname]);
  useEffect(() => { if (!pathname.startsWith("/journey")) setSelectedNo(null); }, [pathname]);

  const go = (to: string) => { playSfx("click"); nav({ to: to as never }); };

  const realms = data?.realms ?? [];
  const persona = data?.persona;
  const avatar = useMemo(() => normalizeAvatar(persona?.avatar as Record<string, unknown> | undefined), [persona]);
  const { currentNo, generated } = realmState(realms);
  const focus = focusForPath(pathname);
  const xp = data?.profile?.xp ?? 0;
  const lv = levelFromXp(xp);
  const name = persona?.hero_name || profile?.full_name?.split(" ")[0] || "Hero";
  const isHub = pathname === "/hub" || pathname === "/";
  const isJourney = pathname.startsWith("/journey");
  const lm = landmarkForPath(pathname);
  const where = isJourney ? "The Realms" : lm ? lm.name : "Aurania · Home";
  const viewNo = selectedNo ?? Math.max(1, Math.min(currentNo, Math.max(generated, 1)));

  const dock = [
    { to: "/hub", label: "Hub", Icon: Home },
    { to: "/journey", label: "Realms", Icon: Swords },
    { to: "/weekly", label: "Quests", Icon: Scroll },
    { to: "/mentor", label: "Oracle", Icon: Sparkles },
  ];

  return (
    <WorldUi.Provider value={{ selectedNo, setSelectedNo, worldOn }}>
      <div className="fixed inset-0 z-0" style={{ background: "var(--body-bg, #0b1020)" }}>
        {worldOn && (
          <Suspense fallback={<div className="h-full grid place-items-center"><Loader2 className="animate-spin text-gold" /></div>}>
            <AuraniaWorld focus={focus} realms={realms} currentNo={currentNo} generated={generated} viewNo={viewNo} avatar={avatar}
              selectedNo={isJourney ? viewNo : null} onSelectRealm={(n) => { playSfx("click"); setSelectedNo(n); if (!isJourney) nav({ to: "/journey" }); }}
              onNavigate={go} />
          </Suspense>
        )}
      </div>

      {/* Top HUD */}
      <header className="fixed top-0 inset-x-0 z-30 p-2 sm:p-3 flex items-start gap-2 pointer-events-none">
        <Link to="/hub" className="pointer-events-auto glass-hud flex items-center gap-2.5 rounded-2xl pl-1.5 pr-3 py-1.5 min-w-0">
          <span className="h-9 w-9 rounded-xl grid place-items-center font-display text-sm font-bold bg-gradient-to-br from-primary/40 to-primary/10 border border-primary/30">{name.charAt(0).toUpperCase()}</span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold leading-tight truncate max-w-[110px] sm:max-w-[180px]">{name}</span>
            <span className="block text-[10px] text-muted-foreground leading-tight">Lv {lv.level} · {lv.title}</span>
            <span className="block h-1 w-20 sm:w-28 mt-1 rounded-full bg-muted overflow-hidden"><span className="block h-full bg-primary transition-all duration-700" style={{ width: `${lv.pct}%` }} /></span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-xs text-gold ml-1"><Flame className="h-3.5 w-3.5" />{data?.profile?.streak_days ?? 0}</span>
        </Link>
        <div className="flex-1 flex justify-center min-w-0">
          <span className="hidden md:inline-flex glass-hud rounded-full px-4 py-2 text-xs items-center gap-2"><Compass className="h-3.5 w-3.5 text-gold" />{where}</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-1.5 relative">
          <ThemeSwitcher />
          <button aria-label="Toggle sound" className="glass-hud h-9 w-9 rounded-full grid place-items-center" onClick={() => { const n = !muted; setMuted(n); setM(n); if (!n) playSfx("click"); }}>
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button aria-label="Menu" onClick={() => setMenu((v) => !v)} className="glass-hud h-9 w-9 rounded-full grid place-items-center"><Settings className="h-4 w-4" /></button>
          {menu && (
            <div className="absolute right-0 top-11 w-48 glass-hud rounded-2xl p-1.5 text-sm">
              <Link to="/profile" className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-accent"><BookOpen className="h-4 w-4" />Profile</Link>
              <Link to="/achievements" className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-accent"><Sparkles className="h-4 w-4" />Achievements</Link>
              <Link to="/welcome" className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-accent"><Scroll className="h-4 w-4" />Replay story</Link>
              <Link to="/pricing" className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-accent"><CreditCard className="h-4 w-4" />Pricing</Link>
              <button className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-accent text-left" onClick={() => supabase.auth.signOut()}><LogOut className="h-4 w-4" />Sign out</button>
            </div>
          )}
        </div>
      </header>

      {/* Panels */}
      {isHub && <HubCards name={name} realms={realms} currentNo={currentNo} generated={generated} hasPersona={!!persona} go={go} worldOn={worldOn} streak={data?.profile?.streak_days ?? 0} xp={xp} dream={(data?.profile?.dream_companies?.[0] as string) ?? ""} />}
      {!isHub && (
        <section className={`fixed z-20 glass-hud overflow-y-auto overscroll-contain
          inset-x-0 top-14 bottom-[4.75rem] sm:inset-x-auto sm:right-4 sm:top-16 sm:bottom-24 sm:rounded-3xl
          ${isJourney ? "sm:w-[min(440px,calc(100vw-2rem))]" : "sm:w-[min(920px,calc(100vw-2rem))]"} ${worldOn ? "" : "sm:left-4 sm:w-auto"}`}>
          {!isJourney && (
            <button aria-label="Close" onClick={() => go("/hub")} className="sticky top-2 float-right mr-2 mt-2 z-10 h-8 w-8 rounded-full grid place-items-center bg-background/70 border border-border hover:bg-accent"><X className="h-4 w-4" /></button>
          )}
          <Outlet />
        </section>
      )}

      {/* Dock */}
      <nav className="fixed bottom-3 inset-x-0 z-30 flex justify-center pointer-events-none">
        <div className="pointer-events-auto glass-hud rounded-full px-2 py-1.5 flex items-end gap-1">
          {dock.slice(0, 2).map((d) => <DockBtn key={d.to} {...d} active={pathname.startsWith(d.to)} onClick={() => go(d.to)} />)}
          <button onClick={() => { playSfx("click"); setMapOpen(true); }} aria-label="World map"
            className="-mt-5 h-14 w-14 rounded-full grid place-items-center bg-gradient-to-br from-primary to-primary/60 text-primary-foreground shadow-xl hover:scale-110 transition-transform">
            <MapIcon className="h-6 w-6" />
          </button>
          {dock.slice(2).map((d) => <DockBtn key={d.to} {...d} active={pathname.startsWith(d.to)} onClick={() => go(d.to)} />)}
        </div>
      </nav>

      {mapOpen && (
        <div className="fixed inset-0 z-40 grid place-items-center p-4 bg-black/55 backdrop-blur-sm" onClick={() => setMapOpen(false)}>
          <div className="glass-hud rounded-3xl p-5 w-full max-w-2xl max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-xl gradient-text">Fast travel</h2>
              <button onClick={() => setMapOpen(false)} aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {LANDMARKS.map((l) => (
                <button key={l.key} onClick={() => go(l.route)} onMouseEnter={() => playSfx("hover")} className="card p-3 text-left hover:scale-[1.03] transition-transform">
                  <span className="block h-1.5 w-8 rounded-full mb-2" style={{ background: l.color }} />
                  <span className="block text-sm font-semibold">{l.name}</span>
                  <span className="block text-[11px] text-muted-foreground">{l.sub}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </WorldUi.Provider>
  );
}

function DockBtn({ label, Icon, active, onClick }: { label: string; Icon: typeof Home; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} onMouseEnter={() => playSfx("hover")} className={`flex flex-col items-center gap-0.5 px-3.5 py-1.5 rounded-2xl text-[10px] transition-all hover:-translate-y-0.5 ${active ? "text-gold bg-primary/10" : "text-muted-foreground hover:text-foreground"}`}>
      <Icon className="h-5 w-5" />{label}
    </button>
  );
}

function HubCards({ name, realms, currentNo, generated, hasPersona, go, worldOn, streak, xp, dream }: {
  streak: number; xp: number; dream: string;
  name: string; realms: { level_no: number; title: string; checkpoints: { id: string; title: string; done: boolean }[] }[];
  currentNo: number; generated: number; hasPersona: boolean; go: (to: string) => void; worldOn: boolean;
}) {
  const cur = realms.find((r) => r.level_no === currentNo);
  const next = cur?.checkpoints.find((c) => !c.done);
  const meta = REALMS.find((r) => r.no === currentNo);
  const lvl = levelFromXp(xp);
  const says = oracleSays({ realms: realms as never, xp, level: lvl.level, streak, hasPersona }, next?.title, meta?.purpose);
  const doneCp = realms.reduce((a, r) => a + r.checkpoints.filter((c) => c.done).length, 0);
  const totalCp = realms.reduce((a, r) => a + r.checkpoints.length, 0);
  const hour = new Date().getHours();
  const hi = hour < 5 ? "Up late" : hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening";
  return (
    <aside className={`fixed z-20 right-3 sm:right-5 top-16 sm:top-20 w-[min(360px,calc(100vw-1.5rem))] space-y-3 ${worldOn ? "" : "left-3 sm:left-1/2 sm:-translate-x-1/2"}`}>
      <div className="glass-hud rounded-3xl p-4">
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold mb-1">{hi}, {name}</p>
        <h1 className="font-display text-xl leading-snug">{!hasPersona ? "Your hero isn't made yet." : generated === 0 ? "The realms are waiting to be forged." : "Today's quest"}</h1>
        {!hasPersona && <button onClick={() => go("/persona")} className="btn-gold mt-3 w-full rounded-xl py-2.5 text-sm font-semibold bg-primary text-primary-foreground">Create my hero</button>}
        {hasPersona && generated === 0 && <button onClick={() => go("/journey")} className="mt-3 w-full rounded-xl py-2.5 text-sm font-semibold bg-primary text-primary-foreground">Forge my realms</button>}
        {next && (
          <>
            <p className="text-[11px] mt-1 mb-2" style={{ color: meta?.color }}>{meta?.name}</p>
            <p className="text-sm font-medium">{next.title}</p>
            <button onClick={() => go("/journey")} className="mt-3 w-full rounded-xl py-2.5 text-sm font-semibold bg-primary text-primary-foreground hover:opacity-90">Walk there →</button>
          </>
        )}
      </div>
      <div className="glass-hud rounded-3xl p-4 flex gap-3 items-start">
        <span className="h-10 w-10 shrink-0 rounded-full grid place-items-center text-lg bg-gradient-to-br from-sky-400/40 to-violet-500/40 border border-white/20">🔮</span>
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-widest text-gold">The Oracle</p>
          <p className="text-sm">{says}</p>
          <div className="flex gap-3 mt-2 text-xs">
            <button className="text-gold hover:underline" onClick={() => go("/mentor")}>Ask me anything →</button>
            <button className="text-muted-foreground hover:underline" onClick={() => go("/achievements")}>Achievements</button>
            <button className="text-muted-foreground hover:underline" onClick={() => shareHeroCard({ name, title: lvl.title, level: lvl.level, xp, pct: lvl.pct, realm: meta?.name ?? "Aurania", realmColor: meta?.color ?? "#6fcf97", dream, done: doneCp, total: totalCp, streak, archetype: "" })}>Share card</button>
          </div>
        </div>
      </div>
      <div className="glass-hud rounded-3xl p-4 text-xs text-muted-foreground space-y-1.5">
        <p><b className="text-foreground">Explore:</b> {worldOn ? "tap the ground to walk, tap buildings to open them, tap your hero (try it)." : "use the map button below to jump anywhere."}</p>
        <p>Drag to look around · scroll to zoom · the gate leads to your realms.</p>
      </div>
    </aside>
  );
}
