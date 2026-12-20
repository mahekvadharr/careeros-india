import { lazy, Suspense, useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { BackgroundOrbs } from "./BackgroundOrbs";

const CosmicScene = lazy(() => import("./CosmicScene"));

function canUse3D() {
  try {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
    if ((navigator.hardwareConcurrency ?? 8) <= 2) return false;
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

// Animated 3D backdrop for the whole site. Falls back to the CSS orbs on weak devices.
export function CosmicBackground() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const [mode, setMode] = useState<"pending" | "3d" | "css">("pending");
  useEffect(() => { setMode(canUse3D() ? "3d" : "css"); }, []);
  if (!(path.startsWith("/auth") || path.startsWith("/onboarding"))) return null;
  if (mode === "css") return <BackgroundOrbs />;
  if (mode === "pending") return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <Suspense fallback={null}>
        <CosmicScene />
      </Suspense>
    </div>
  );
}
