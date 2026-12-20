import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { getProfile } from "@/lib/profile.functions";
import { Loader2 } from "lucide-react";
import WorldShell from "@/components/world/WorldShell";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const nav = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [ready, setReady] = useState(false);
  const [storySeen, setStorySeen] = useState<boolean | null>(null);
  const uidRef = useRef<string | null>(null);
  const readFlag = () => { try { return !!(uidRef.current && localStorage.getItem(`careeros_story_seen_${uidRef.current}`)); } catch { return false; } };
  const hasSession = useRef(false);
  const didInitialCheck = useRef(false);

  useEffect(() => {
    let mounted = true;
    const check = async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!mounted) return;
      if (!sess.session) {
        if (!hasSession.current) nav({ to: "/auth" });
        return;
      }
      hasSession.current = true;
      uidRef.current = sess.session.user.id;
      setStorySeen(!!sess.session.user.user_metadata?.story_seen || readFlag());
      const expiresAt = (sess.session.expires_at ?? 0) * 1000;
      if (expiresAt - Date.now() < 60_000) await supabase.auth.refreshSession();
      if (mounted && !didInitialCheck.current) {
        didInitialCheck.current = true;
        setReady(true);
      }
    };
    check();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (!mounted) return;
      if (event === "SIGNED_OUT") {
        hasSession.current = false;
        didInitialCheck.current = false;
        setReady(false);
        nav({ to: "/auth" });
      }
    });
    return () => { mounted = false; subscription.unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchProfile = useServerFn(getProfile);
  const { data, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: () => fetchProfile(),
    enabled: ready,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });

  useEffect(() => {
    if (!ready || isLoading || storySeen === null) return;
    const seen = storySeen || readFlag();
    if (!seen && pathname !== "/welcome") { nav({ to: "/welcome" }); return; }
    const profile = data?.profile;
    if (profile && !profile.onboarded && pathname !== "/onboarding" && pathname !== "/welcome") {
      nav({ to: "/onboarding" });
    }
  }, [ready, isLoading, data, pathname, nav, storySeen]);

  if (!ready || isLoading) {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 text-gold animate-spin" />
          <p className="text-xs text-muted-foreground">Opening the gates…</p>
        </div>
      </div>
    );
  }

  if (pathname === "/onboarding" || pathname === "/welcome") return <Outlet />;

  return <WorldShell profile={data?.profile} />;
}
