import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SCENE, useTheme } from "@/lib/theme";

export function Fireflies({ center = [0, 2.5, 2], spread = 14, count = 120 }: { center?: [number, number, number]; spread?: number; count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const T = SCENE[useTheme()];
  const { geo, seeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const seeds = Array.from({ length: count }, () => ({ x: (Math.random() - 0.5) * spread * 2, y: Math.random() * 6, z: (Math.random() - 0.5) * spread * 2, p: Math.random() * 6.28, s: 0.3 + Math.random() * 0.7 }));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { geo: g, seeds };
  }, [count, spread]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const a = geo.attributes.position as THREE.BufferAttribute;
    seeds.forEach((d, i) => {
      a.setXYZ(i, center[0] + d.x + Math.sin(t * d.s + d.p) * 1.2, center[1] + d.y * 0.6 + Math.sin(t * d.s * 1.3 + d.p) * 0.6, center[2] + d.z + Math.cos(t * d.s + d.p) * 1.2);
    });
    a.needsUpdate = true;
    if (ref.current) (ref.current.material as THREE.PointsMaterial).opacity = 0.55 + Math.sin(t * 2) * 0.25;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={T.clouds ? 0.16 : 0.22} color={T.clouds ? "#fff2a8" : "#ffe9a0"} transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

type Burst = { t: number; origin: THREE.Vector3; vel: Float32Array; kind: string };

// Confetti + shockwave that fires on window "aurania:celebrate" events.
export function Celebration({ heroPos }: { heroPos: { current: THREE.Vector3 } }) {
  const N = 160;
  const pts = useRef<THREE.Points>(null);
  const ring = useRef<THREE.Mesh>(null);
  const burst = useRef<Burst | null>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const c = new Float32Array(N * 3);
    const cols = ["#ffd86b", "#ff6bb5", "#5fd4ff", "#a3e635", "#b388ff", "#ffffff"].map((x) => new THREE.Color(x));
    for (let i = 0; i < N; i++) { const k = cols[i % cols.length]; c.set([k.r, k.g, k.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return g;
  }, []);

  useEffect(() => {
    const on = (e: Event) => {
      const kind = (e as CustomEvent).detail?.kind ?? "clear";
      const power = kind === "level" ? 9 : kind === "realm" ? 8 : 5.5;
      const vel = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        const a = Math.random() * Math.PI * 2; const r = Math.random() * power;
        vel[i * 3] = Math.cos(a) * r * 0.6; vel[i * 3 + 1] = 4 + Math.random() * power; vel[i * 3 + 2] = Math.sin(a) * r * 0.6;
      }
      burst.current = { t: 0, origin: heroPos.current.clone().add(new THREE.Vector3(0, 2, 0)), vel, kind };
    };
    window.addEventListener("aurania:celebrate", on);
    return () => window.removeEventListener("aurania:celebrate", on);
  }, [heroPos]);

  useFrame((_, dt) => {
    const b = burst.current;
    if (!pts.current || !ring.current) return;
    if (!b) { pts.current.visible = false; ring.current.visible = false; return; }
    b.t += dt;
    const life = b.kind === "clear" ? 2.2 : 3.2;
    if (b.t > life) { burst.current = null; return; }
    pts.current.visible = true;
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      a.setXYZ(i, b.origin.x + b.vel[i * 3] * b.t, b.origin.y + b.vel[i * 3 + 1] * b.t - 5.5 * b.t * b.t, b.origin.z + b.vel[i * 3 + 2] * b.t);
    }
    a.needsUpdate = true;
    (pts.current.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - b.t / life);
    ring.current.visible = b.kind !== "clear";
    ring.current.position.set(b.origin.x, b.origin.y - 1.9, b.origin.z);
    const s = 1 + b.t * 14; ring.current.scale.set(s, s, s);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.7 - b.t / 1.6);
  });

  return (
    <>
      <points ref={pts} geometry={geo} visible={false} frustumCulled={false}>
        <pointsMaterial size={0.32} vertexColors transparent opacity={1} depthWrite={false} sizeAttenuation />
      </points>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.9, 1, 48]} />
        <meshBasicMaterial color="#ffd86b" transparent opacity={0.7} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </>
  );
}

export function celebrate(kind: "clear" | "realm" | "level") {
  window.dispatchEvent(new CustomEvent("aurania:celebrate", { detail: { kind } }));
}
