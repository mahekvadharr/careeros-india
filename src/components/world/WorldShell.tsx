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
import AvatarSnapshot from "@/components/journey/AvatarSnapshot";
import { hasHeroShot, heroShotKey, setHeroShot } from "@/lib/heroshot";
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
    // 3D is on whenever WebGL works. Add ?lite=1 to the URL (or set localStorage careeros_lite=1) for lightweight mode.
    let lite = false;
    try { lite = new URLSearchParams(location.search).get("lite") === "1" || localStorage.getItem("careeros_lite") === "1"; } catch { /* ignore */ }
    setWorldOn(webglOk() && !lite);
    setM(isMuted());
    return startAutoTheme();
  }, []);
  useEffect(() => { setMapOpen(false); setMenu(false); }, [pathname]);
  // The app is a fixed canvas with its own scrolling panels. Locking the page itself stops the mobile browser toolbar
  // and dropdown scroll-locks from shifting the top bar and dock.
  useEffect(() => {
    const h = document.documentElement, b = document.body;
    const prev = [h.style.overflow, b.style.overflow, h.style.overscrollBehavior, b.style.position, b.style.inset, b.style.width];
    h.style.overflow = "hidden"; b.style.overflow = "hidden"; h.style.overscrollBehavior = "none";
    b.style.position = "fixed"; b.style.inset = "0"; b.style.width = "100%";
    return () => { [h.style.overflow, b.style.overflow, h.style.overscrollBehavior, b.style.position, b.style.inset, b.style.width] = prev; };
  }, []);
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
  const shotKey = heroShotKey(avatar);
  const [shotDone, setShotDone] = useState<string>("");
  const needShot = !!persona && worldOn && shotDone !== shotKey && !hasHeroShot(shotKey);
  const viewNo = selectedNo ?? Math.max(1, Math.min(currentNo, Math.max(generated, 1)));

  const dock = [
    { to: "/hub", label: "Hub", Icon: Home },
    { to: "/journey", label: "Realms", Icon: Swords },
    { to: "/weekly", label: "Quests", Icon: Scroll },
    { to: "/mentor", label: "Oracle", Icon: Sparkles },
  ];

  return (
    <WorldUi.Provider value={{ selectedNo, setSelectedNo, worldOn }}>
      <div className="fixed inset-0 z-0 h-[100dvh]" style={{ background: "var(--body-bg, #0b1020)" }}>
        {worldOn && (
          <Suspense fallback={<div className="h-full grid place-items-center"><Loader2 className="animate-spin text-gold" /></div>}>
            <AuraniaWorld focus={focus} realms={realms} currentNo={currentNo} generated={generated} viewNo={viewNo} avatar={avatar}
              selectedNo={isJourney ? viewNo : null} onSelectRealm={(n) => { playSfx("click"); setSelectedNo(n); if (!isJourney) nav({ to: "/journey" }); }}
              onNavigate={go} />
          </Suspense>
        )}
      </div>

      {needShot && <AvatarSnapshot avatar={avatar} onShot={(u) => { setHeroShot(shotKey, u); setShotDone(shotKey); }} />}

      {/* Top bar */}
      <header className="fixed top-0 inset-x-0 z-30 px-4 sm:px-7 py-4 flex items-center gap-3 pointer-events-none">
        <Link to="/hub" className="pointer-events-auto flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-full grid place-items-center bg-white text-[#0b1020] font-display text-sm font-bold">C</span>
          <span className="hidden sm:block text-sm font-medium tracking-wide">CareerOS</span>
        </Link>
        {!isHub && (
          <span className="pointer-events-auto glass-hud rounded-full pl-1.5 pr-3 py-1 flex items-center gap-2 text-xs">
            <span className="h-6 w-6 rounded-full bg-primary/30 grid place-items-center text-[11px] font-bold">{name.charAt(0).toUpperCase()}</span>Lv {lv.level} · {where}
          </span>
        )}
        <div className="flex-1" />
        <div className="pointer-events-auto flex items-center gap-2 relative">
          <ThemeSwitcher />
          <button aria-label="Toggle sound" className="glass-hud h-10 w-10 rounded-full grid place-items-center" onClick={() => { const n = !muted; setMuted(n); setM(n); if (!n) playSfx("click"); }}>
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button aria-label="Menu" onClick={() => setMenu((v) => !v)} className="glass-hud h-10 rounded-full px-4 flex items-center gap-2 text-sm">Menu <Settings className="h-4 w-4" /></button>
          {menu && (
            <div className="absolute right-0 top-12 w-52 glass-hud rounded-2xl p-1.5 text-sm">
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
        <section className={`fixed z-20 glass-hud overflow-y-auto overscroll-contain world-panel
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
  name: string; realms: { level_no: number; title: string; checkpoints: { id: string; title: string; done: boolean }[] }[];
  currentNo: number; generated: number; hasPersona: boolean; go: (to: string) => void; worldOn: boolean;
  streak: number; xp: number; dream: string;
}) {
  const cur = realms.find((r) => r.level_no === currentNo);
  const next = cur?.checkpoints.find((c) => !c.done);
  const meta = REALMS.find((r) => r.no === currentNo) ?? REALMS[0];
  const lvl = levelFromXp(xp);
  const says = oracleSays({ realms: realms as never, xp, level: lvl.level, streak, hasPersona }, next?.title, meta.purpose);
  const doneCp = realms.reduce((a, r) => a + r.checkpoints.filter((c) => c.done).length, 0);
  const totalCp = realms.reduce((a, r) => a + r.checkpoints.length, 0);
  const cta = !hasPersona ? ["Create my hero", "/persona"] : generated === 0 ? ["Forge my realms", "/journey"] : ["Continue quest", "/journey"];
  return (
    <>
      {/* scrim so text stays readable over any mood */}
      <div className="fixed inset-y-0 right-0 w-full lg:w-[58%] z-10 pointer-events-none bg-gradient-to-l from-black/85 via-black/60 lg:via-black/50 to-transparent" />
      <div className="fixed z-20 inset-x-0 top-36 lg:top-16 bottom-24 overflow-y-auto scroll-slim lg:left-auto lg:right-0 lg:w-[46%] px-5 sm:px-8 lg:pr-14 text-white">
        <p className="inline-flex items-center gap-2 text-[13px] text-white/85 mb-4"><span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />{meta.purpose} · Act {meta.act}</p>
        <h1 className="font-editorial text-[44px] sm:text-6xl leading-[0.98]">
          Level {lvl.level},<br />{lvl.title}.<br /><em style={{ color: meta.color }}>{meta.name}.</em>
        </h1>
        <p className="mt-4 max-w-md text-[15px] text-white/75 leading-relaxed">{says}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={() => go(cta[1])} className="pill-light px-6 py-3 text-sm hover:scale-105 transition-transform">{cta[0]} →</button>
          <button onClick={() => go("/mentor")} className="rounded-full px-6 py-3 text-sm border border-white/30 hover:bg-white/10">Ask the Oracle</button>
        </div>

        {/* Levels, shown next to the persona on the left */}
        <div className="mt-8 flex items-center justify-between text-[11px] uppercase tracking-[0.25em] text-white/60">
          <span>Your path</span><span>{doneCp}/{totalCp || "?"} checkpoints</span>
        </div>
        <ol className="mt-3 space-y-2">
          {REALMS.map((r) => {
            const rl = realms.find((x) => x.level_no === r.no);
            const d = rl ? rl.checkpoints.filter((c) => c.done).length : 0;
            const t = rl ? rl.checkpoints.length : 0;
            const cleared = !!rl && t > 0 && d === t;
            const isCur = r.no === currentNo && !!rl;
            const locked = !rl || r.no > currentNo;
            return (
              <li key={r.no}>
                <button onClick={() => go("/journey")} onMouseEnter={() => playSfx("hover")}
                  className={`w-full text-left flex items-center gap-3 rounded-2xl px-3 py-2.5 border transition-all hover:translate-x-1 ${isCur ? "bg-white/15 border-white/40" : "bg-white/5 border-white/10"} ${locked ? "opacity-55" : ""}`}>
                  <span className="h-9 w-9 shrink-0 rounded-full grid place-items-center text-sm font-semibold" style={{ background: cleared || isCur ? r.color : "rgba(255,255,255,.12)", color: cleared || isCur ? "#0b1020" : "#fff" }}>
                    {cleared ? "✓" : locked ? "🔒" : r.no}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium truncate">{r.name}</span>
                    <span className="block text-[11px] text-white/60 truncate">{r.purpose}</span>
                  </span>
                  <span className="w-14 shrink-0">
                    <span className="block h-1.5 rounded-full bg-white/15 overflow-hidden"><span className="block h-full" style={{ width: `${t ? (d / t) * 100 : 0}%`, background: r.color }} /></span>
                    <span className="block text-[10px] text-white/50 text-right mt-0.5">{t ? `${d}/${t}` : "—"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        {!worldOn && <p className="mt-4 text-xs text-white/60">Lightweight mode is on. Use the map button below to jump anywhere.</p>}
      </div>

      {/* Persona card: always visible. Left on desktop, top strip on mobile */}
      <div className="fixed z-20 left-3 right-3 top-16 lg:right-auto lg:left-8 lg:top-20 lg:w-[310px] rounded-3xl bg-black/50 backdrop-blur-xl border border-white/20 p-3 lg:p-4 text-white flex lg:block items-center gap-3">
        <span className="h-14 w-14 lg:h-20 lg:w-20 shrink-0 rounded-2xl lg:rounded-3xl grid place-items-center font-editorial text-3xl lg:text-5xl bg-gradient-to-br from-white/30 to-white/5 border border-white/25 lg:mb-3">{name.charAt(0).toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] uppercase tracking-[0.25em] text-white/60">Your persona</p>
          <p className="font-editorial text-2xl lg:text-3xl leading-tight truncate">{hasPersona ? name : "No hero yet"}</p>
          <p className="text-xs text-white/70 truncate">{hasPersona ? `${lvl.title}${dream ? ` · heading to ${dream}` : ""}` : "Make your character to start your journey"}</p>
          {hasPersona ? (
            <>
              <div className="mt-2 h-1.5 rounded-full bg-white/15 overflow-hidden"><div className="h-full bg-white" style={{ width: `${lvl.pct}%` }} /></div>
              <div className="mt-1 flex justify-between text-[11px] text-white/60"><span>{lvl.xpIntoLevel}/{lvl.xpForNext} XP</span><span>🔥 {streak}-day streak</span></div>
              <div className="hidden lg:flex mt-3 gap-2 text-xs">
                <button onClick={() => go("/persona")} className="rounded-full border border-white/25 px-3 py-1.5 hover:bg-white/10">Edit look</button>
                <button onClick={() => go("/achievements")} className="rounded-full border border-white/25 px-3 py-1.5 hover:bg-white/10">Achievements</button>
                <button onClick={() => shareHeroCard({ name, title: lvl.title, level: lvl.level, xp, pct: lvl.pct, realm: meta.name, realmColor: meta.color, dream, done: doneCp, total: totalCp, streak, archetype: "" })} className="rounded-full border border-white/25 px-3 py-1.5 hover:bg-white/10">Share</button>
              </div>
            </>
          ) : (
            <button onClick={() => go("/persona")} className="pill-light mt-2 px-4 py-2 text-xs">Create my hero →</button>
          )}
        </div>
      </div>
    </>
  );
}
