import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";
import Avatar3D from "@/components/journey/Avatar3D";
import SceneSky from "@/components/journey/SceneSky";
import Landmarks from "./Landmarks";
import HomeIsland from "./HomeIsland";
import Sea from "./Sea";
import { Fireflies, Celebration } from "./Effects";
import { Island, Bridge } from "./Realms";
import { REALMS, type Realm } from "@/lib/journey";
import type { AvatarConfig } from "@/lib/avatar";
import { LANDMARKS, PLAZA, GATE_POINT, HOME_R, realmPos, realmStand, standSpot, type Focus, type LandmarkKey } from "@/lib/world";
import { playSfx } from "@/lib/sfx";

const TOP = 0.45;
const LINES = ["main character energy ✨", "we're so back", "lock in 🔒", "it's giving future CEO", "no cap, you've got this", "one checkpoint at a time", "future you says thanks"];

type Zone = "home" | "gate" | number;
type Dest = { key: string; zone: Zone; point: THREE.Vector3 };
type HeroState = { pos: THREE.Vector3; walking: boolean; zone: Zone };

function buildRoute(from: Zone, dest: Dest): Array<{ p: THREE.Vector3; zone: Zone }> {
  const S = (i: number) => ({ p: realmStand(i), zone: i as Zone });
  const out: Array<{ p: THREE.Vector3; zone: Zone }> = [];
  if (typeof dest.zone === "number") {
    if (from === "home") out.push({ p: GATE_POINT.clone(), zone: "gate" }, ...Array.from({ length: dest.zone + 1 }, (_, k) => S(k)));
    else if (from === "gate") out.push(...Array.from({ length: dest.zone + 1 }, (_, k) => S(k)));
    else if (dest.zone > from) for (let k = from + 1; k <= dest.zone; k++) out.push(S(k));
    else if (dest.zone < from) for (let k = from - 1; k >= dest.zone; k--) out.push(S(k));
  } else {
    if (typeof from === "number") { for (let k = from - 1; k >= 0; k--) out.push(S(k)); out.push({ p: GATE_POINT.clone(), zone: "gate" }); }
    out.push({ p: dest.point.clone(), zone: "home" });
  }
  return out;
}

function Hero({ avatar, dest, heroRef, pointer, walkEnabled }: {
  avatar: AvatarConfig; dest: Dest; heroRef: React.MutableRefObject<HeroState>; pointer: React.MutableRefObject<{ x: number; y: number }>; walkEnabled: boolean;
}) {
  const g = useRef<THREE.Group>(null);
  const jump = useRef(0);
  const route = useRef<Array<{ p: THREE.Vector3; zone: Zone }>>([]);
  const walkFlag = useRef(false);
  const face = useRef(0);
  const [bubble, setBubble] = useState<string | null>(null);
  const [marker, setMarker] = useState<{ p: THREE.Vector3; t: number } | null>(null);
  const markerRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    const f = () => { jump.current = 0.7; };
    window.addEventListener("aurania:celebrate", f);
    return () => window.removeEventListener("aurania:celebrate", f);
  }, []);
  useEffect(() => { route.current = buildRoute(heroRef.current.zone, dest); }, [dest.key]); // eslint-disable-line

  useFrame((_, dt) => {
    const h = heroRef.current;
    const wp = route.current[0];
    if (wp) {
      const dir = wp.p.clone().sub(h.pos); dir.y = 0;
      const dist = dir.length();
      let remaining = dist; for (let i = 1; i < route.current.length; i++) remaining += route.current[i].p.distanceTo(route.current[i - 1].p);
      const speed = remaining > 30 ? 16 : 6;
      if (dist < 0.2) { h.zone = wp.zone; route.current.shift(); }
      else { h.pos.addScaledVector(dir.normalize(), Math.min(dist, speed * dt)); face.current = Math.atan2(dir.x, dir.z); }
      h.walking = true;
    } else h.walking = false;
    walkFlag.current = h.walking;
    if (g.current) {
      let y = TOP + 0.05;
      if (jump.current > 0) { jump.current -= dt; y += Math.sin((1 - Math.max(0, jump.current) / 0.7) * Math.PI) * 0.9; }
      g.current.position.set(h.pos.x, y, h.pos.z);
      g.current.rotation.y = THREE.MathUtils.lerp(g.current.rotation.y, h.walking ? face.current : 0, 0.18);
    }
    if (markerRef.current && marker) {
      const t = (marker.t += dt);
      const s = 0.4 + t * 2.2; markerRef.current.scale.set(s, s, s);
      (markerRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.8 - t * 1.4);
      if (t > 0.6) setMarker(null);
    }
  });

  return (
    <>
      <group ref={g} scale={1.45}
        onClick={(e) => { e.stopPropagation(); jump.current = 0.7; playSfx("emote"); setBubble(LINES[Math.floor(Math.random() * LINES.length)]); window.setTimeout(() => setBubble(null), 2300); }}
        onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = "auto"; }}>
        <Avatar3D config={avatar} walkRef={walkFlag} lookRef={pointer} />
        {bubble && (
          <Html zIndexRange={[5, 0]} position={[0, 2.9, 0]} center distanceFactor={9} style={{ pointerEvents: "none" }}>
            <div style={{ background: "#fff", color: "#1d2340", padding: "6px 12px", borderRadius: 14, fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", boxShadow: "0 6px 20px rgba(0,0,0,.35)", fontFamily: "Inter, sans-serif" }}>{bubble}</div>
          </Html>
        )}
      </group>
      {marker && (
        <mesh ref={markerRef} position={[marker.p.x, TOP + 0.06, marker.p.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.8, 1, 32]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.8} depthWrite={false} />
        </mesh>
      )}
      {/* click-to-walk ground (home island only) */}
      <mesh position={[0, TOP + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}
        onPointerDown={(e) => {
          if (!walkEnabled || heroRef.current.zone !== "home") return;
          const p = e.point.clone(); p.y = 0;
          if (Math.hypot(p.x, p.z) > HOME_R - 1) return;
          e.stopPropagation(); playSfx("click");
          route.current = [{ p, zone: "home" }]; setMarker({ p, t: 0 });
        }}>
        <circleGeometry args={[HOME_R - 0.5, 32]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  );
}

function shotFor(focus: Focus, viewNo: number, wide: boolean) {
  if (focus.kind === "landmark") {
    const lm = LANDMARKS.find((l) => l.key === focus.key)!;
    return { cam: new THREE.Vector3(lm.x * 0.55 + 2.4, 6.2, lm.z + 12.5), look: new THREE.Vector3(lm.x + 3.6, 2, lm.z) };
  }
  if (focus.kind === "journey") {
    const p = realmPos(Math.max(0, Math.min(REALMS.length, viewNo) - 1));
    return { cam: new THREE.Vector3(p.x + 1.5, 7, p.z + 13.5), look: new THREE.Vector3(p.x, 1.4, p.z + 0.5) };
  }
  if (wide) return { cam: new THREE.Vector3(2.5, 5.2, 18), look: new THREE.Vector3(7.2, 2.4, 2) };
  return { cam: new THREE.Vector3(0, 9, 17), look: new THREE.Vector3(0, 2.2, 2) };
}

function Rig({ focus, viewNo, heroRef }: { focus: Focus; viewNo: number; heroRef: React.MutableRefObject<HeroState> }) {
  const { camera, controls, size } = useThree();
  const wide = size.width / size.height > 1.15;
  const key = `${wide}:${focus.kind}:${focus.kind === "landmark" ? focus.key : ""}:${focus.kind === "journey" ? viewNo : ""}`;
  const trans = useRef(2.6);
  const wasWalking = useRef(false);
  const first = useRef(true);
  useEffect(() => { trans.current = 2.6; }, [key]);

  useFrame((_, dt) => {
    const c = controls as unknown as { target: THREE.Vector3; update: () => void; enabled: boolean } | null;
    if (!c) return;
    const h = heroRef.current;
    const following = focus.kind === "journey" && h.walking;
    if (wasWalking.current && !h.walking) trans.current = 1.8;
    wasWalking.current = h.walking && focus.kind === "journey";
    let want = shotFor(focus, viewNo, wide);
    if (following) want = { cam: new THREE.Vector3(h.pos.x + 1.5, h.pos.y + 6.5, h.pos.z + 11), look: new THREE.Vector3(h.pos.x, 1.6, h.pos.z - 1) };
    if (first.current) { camera.position.copy(want.cam); c.target.copy(want.look); first.current = false; c.update(); return; }
    if (following || trans.current > 0) {
      const k = 1 - Math.exp(-dt * (following ? 4 : 2.4));
      camera.position.lerp(want.cam, k); c.target.lerp(want.look, k);
      if (!following) trans.current -= dt;
      c.enabled = false;
    } else c.enabled = true;
    c.update();
  });
  return null;
}

function ScrollRig({ scrollRef }: { scrollRef: React.MutableRefObject<number> }) {
  const { camera } = useThree();
  const u = useRef(0);
  const { camC, lookC } = useMemo(() => {
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const lm = (k: LandmarkKey) => LANDMARKS.find((l) => l.key === k)!;
    const o = lm("oracle"), a = lm("armory"), s = lm("starchart");
    const cams = [V(0, 17, 26), V(o.x - 1, 6, o.z + 11), V(s.x + 1, 6, s.z + 11), V(a.x + 2, 5.5, a.z + 11), V(0, 6, -2), V(0, 5, -16)];
    const looks = [V(0, 1, 0), V(o.x, 3.5, o.z), V(s.x, 3, s.z), V(a.x, 1.5, a.z), V(0, 3, -9), V(0, 3, -27)];
    [0, 2, 4, 6, 9].forEach((i) => { const p = realmPos(i); cams.push(V(p.x + 3, 7, p.z + 13)); looks.push(V(p.x, 1.5, p.z)); });
    return { camC: new THREE.CatmullRomCurve3(cams, false, "catmullrom", 0.4), lookC: new THREE.CatmullRomCurve3(looks, false, "catmullrom", 0.4) };
  }, []);
  useFrame((_, dt) => {
    u.current += (scrollRef.current - u.current) * (1 - Math.exp(-dt * 3));
    const t = Math.min(1, Math.max(0, u.current));
    camera.position.copy(camC.getPoint(t)); camera.lookAt(lookC.getPoint(t));
  });
  return null;
}

export type AuraniaWorldProps = {
  mode?: "app" | "landing";
  focus: Focus;
  realms: Realm[];
  currentNo: number;
  generated: number;
  viewNo: number;
  avatar: AvatarConfig;
  selectedNo?: number | null;
  onSelectRealm?: (no: number) => void;
  onNavigate: (route: string) => void;
  scrollRef?: React.MutableRefObject<number>;
};

export default function AuraniaWorld({ mode = "app", focus, realms, currentNo, generated, viewNo, avatar, selectedNo, onSelectRealm, onNavigate, scrollRef }: AuraniaWorldProps) {
  const pointer = useRef({ x: 0, y: 0 });
  const heroRef = useRef<HeroState>({ pos: PLAZA.clone(), walking: false, zone: "home" });
  const group = useRef<THREE.Group>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const m = (e: PointerEvent) => { pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1; pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1; };
    const v = () => setVisible(!document.hidden);
    window.addEventListener("pointermove", m, { passive: true }); document.addEventListener("visibilitychange", v);
    return () => { window.removeEventListener("pointermove", m); document.removeEventListener("visibilitychange", v); };
  }, []);

  const dest: Dest = useMemo(() => {
    if (mode === "app" && focus.kind === "journey") {
      const idx = Math.max(0, Math.min(REALMS.length, Math.max(1, Math.min(currentNo, Math.max(generated, 1)))) - 1);
      return { key: `realm-${idx}`, zone: idx, point: realmStand(idx) };
    }
    if (mode === "app" && focus.kind === "landmark") {
      const lm = LANDMARKS.find((l) => l.key === focus.key)!;
      return { key: `lm-${lm.key}`, zone: "home", point: standSpot(lm) };
    }
    return { key: "plaza", zone: "home", point: PLAZA.clone() };
  }, [focus, currentNo, generated, mode]);

  const activeKey = focus.kind === "landmark" ? focus.key : null;
  const stateOf = (no: number): "locked" | "current" | "cleared" => {
    if (mode === "landing") return "current";
    if (no <= generated) {
      const r = realms.find((x) => x.level_no === no);
      const cleared = !!r && r.checkpoints.length > 0 && r.checkpoints.every((c) => c.done);
      return cleared ? "cleared" : no === currentNo ? "current" : "locked";
    }
    return "locked";
  };

  return (
    <Canvas dpr={[1, 1.5]} frameloop={visible ? "always" : "never"} camera={{ position: [0, 15, 22], fov: 48, far: 600 }} gl={{ antialias: false, powerPreference: "low-power" }}>
      <SceneSky stars={1800} fogNear={45} fogFar={210} />
      <Sea />
      <ParallaxGroup refObj={group} pointer={pointer} enabled={mode === "landing" || focus.kind !== "journey"}>
        <HomeIsland />
        <Landmarks activeKey={activeKey} onNavigate={onNavigate} />
        <Fireflies />
        {REALMS.map((r, i) => (
          <Island key={r.no} idx={i} realm={realms.find((x) => x.level_no === r.no)} color={r.color} theme={r.theme} name={r.name}
            state={stateOf(r.no)} selected={selectedNo === r.no} showLabel={mode === "app" && r.no <= Math.max(currentNo, generated) + 1} onSelect={() => onSelectRealm?.(r.no)} />
        ))}
        <Bridge a={new THREE.Vector3(0, 0, -11.2)} b={realmPos(0)} lit={generated > 0} color="#b388ff" />
        {REALMS.slice(0, -1).map((r, i) => (
          <Bridge key={r.no} a={realmPos(i)} b={realmPos(i + 1)} lit={stateOf(r.no) === "cleared"} color={r.color} />
        ))}
        <Hero avatar={avatar} dest={dest} heroRef={heroRef} pointer={pointer} walkEnabled={mode === "app" && focus.kind === "overview"} />
        <Celebration heroPos={{ get current() { return heroRef.current.pos; } } as { current: THREE.Vector3 }} />
      </ParallaxGroup>
      {mode === "app" ? (
        <>
          <OrbitControls makeDefault enablePan={false} enableDamping minDistance={5} maxDistance={42} minPolarAngle={Math.PI / 8} maxPolarAngle={Math.PI / 2.1} />
          <Rig focus={focus} viewNo={viewNo} heroRef={heroRef} />
        </>
      ) : (
        <ScrollRig scrollRef={scrollRef ?? { current: 0 }} />
      )}
    </Canvas>
  );
}

function ParallaxGroup({ children, refObj, pointer, enabled }: { children: React.ReactNode; refObj: React.RefObject<THREE.Group | null>; pointer: React.MutableRefObject<{ x: number; y: number }>; enabled: boolean }) {
  useFrame(() => {
    const g = refObj.current; if (!g) return;
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, enabled ? pointer.current.x * 0.035 : 0, 0.05);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, enabled ? pointer.current.y * 0.015 : 0, 0.05);
  });
  return <group ref={refObj as React.RefObject<THREE.Group>}>{children}</group>;
}
