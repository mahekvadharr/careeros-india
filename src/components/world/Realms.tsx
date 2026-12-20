import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { SCENE, useTheme } from "@/lib/theme";
import { realmPos } from "@/lib/world";
import type { Realm } from "@/lib/journey";

export { realmPos };

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const TOP = 0.45;

function Tree({ x, z, s = 1, color = "#2e8b57" }: { x: number; z: number; s?: number; color?: string }) {
  return (
    <group position={[x, TOP, z]} scale={s}>
      <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.07, 0.09, 0.5, 5]} /><meshStandardMaterial color="#5a3d26" flatShading /></mesh>
      <mesh position={[0, 0.85, 0]}><coneGeometry args={[0.42, 0.9, 6]} /><meshStandardMaterial color={color} flatShading /></mesh>
      <mesh position={[0, 1.3, 0]}><coneGeometry args={[0.3, 0.7, 6]} /><meshStandardMaterial color={color} flatShading /></mesh>
    </group>
  );
}

function House({ x, z, c }: { x: number; z: number; c: string }) {
  return (
    <group position={[x, TOP, z]}>
      <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.8, 0.6, 0.8]} /><meshStandardMaterial color="#d8c9a8" flatShading /></mesh>
      <mesh position={[0, 0.8, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.7, 0.5, 4]} /><meshStandardMaterial color={c} flatShading /></mesh>
    </group>
  );
}

function Decor({ theme, color, seed }: { theme: string; color: string; seed: number }) {
  const items = useMemo(() => {
    const r = rng(seed * 97 + 13);
    const ring = (n: number, min: number, max: number) =>
      Array.from({ length: n }, () => {
        let a = r() * Math.PI * 2;
        if (Math.sin(a) > 0.3) a = -a; // keep the front of the island clear for the hero
        const d = min + r() * (max - min);
        return { x: Math.cos(a) * d, z: Math.sin(a) * d, s: 0.7 + r() * 0.8, h: 1 + r() * 2.5 };
      });
    return { few: ring(5, 1.2, 2.6), many: ring(14, 0.8, 2.8), tall: ring(5, 1.4, 2.6) };
  }, [seed]);

  if (theme === "village")
    return <>{items.few.slice(0, 4).map((p, i) => <House key={i} x={p.x} z={p.z} c={["#c0392b", "#d35400", "#8e44ad", "#2c82c9"][i % 4]} />)}{items.many.slice(0, 5).map((p, i) => <Tree key={i} x={p.x} z={p.z} s={0.7} />)}</>;
  if (theme === "forest")
    return <>{items.many.map((p, i) => <Tree key={i} x={p.x} z={p.z} s={p.s} color={i % 3 ? "#1f8a5c" : "#2fbf8a"} />)}</>;
  if (theme === "mountain")
    return (
      <>
        {items.tall.map((p, i) => (
          <group key={i} position={[p.x, TOP, p.z]}>
            <mesh position={[0, p.h / 2, 0]}><coneGeometry args={[0.8 * p.s, p.h, 5]} /><meshStandardMaterial color="#556089" flatShading /></mesh>
            <mesh position={[0, p.h - 0.2, 0]}><coneGeometry args={[0.35 * p.s, 0.5, 5]} /><meshStandardMaterial color="#f2f5ff" flatShading /></mesh>
          </group>
        ))}
      </>
    );
  if (theme === "citadel")
    return (
      <>
        {items.tall.map((p, i) => (
          <group key={i} position={[p.x, TOP, p.z]}>
            <mesh position={[0, p.h / 2, 0]}><cylinderGeometry args={[0.32, 0.4, p.h, 6]} /><meshStandardMaterial color="#2b3150" flatShading /></mesh>
            <mesh position={[0, p.h + 0.25, 0]}><coneGeometry args={[0.45, 0.6, 6]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} flatShading /></mesh>
          </group>
        ))}
      </>
    );
  // castle
  return (
    <group position={[0, TOP, -0.6]}>
      <mesh position={[0, 1.1, 0]}><boxGeometry args={[1.8, 2.2, 1.6]} /><meshStandardMaterial color="#232a52" flatShading /></mesh>
      {[-1, 1].map((x) => (
        <group key={x} position={[x * 1.1, 0, 0]}>
          <mesh position={[0, 1.5, 0]}><cylinderGeometry args={[0.35, 0.4, 3, 6]} /><meshStandardMaterial color="#2b3366" flatShading /></mesh>
          <mesh position={[0, 3.3, 0]}><coneGeometry args={[0.5, 0.8, 6]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} flatShading /></mesh>
        </group>
      ))}
      <mesh position={[0, 2.8, 0]}><coneGeometry args={[0.8, 1.1, 4]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} flatShading /></mesh>
    </group>
  );
}

export function Island({
  idx, realm, color, theme, name, state, selected, onSelect, showLabel,
}: {
  showLabel: boolean; idx: number; realm: Realm | undefined; color: string; theme: string; name: string;
  state: "locked" | "current" | "cleared"; selected: boolean; onSelect: () => void;
}) {
  const pos = realmPos(idx);
  const T = SCENE[useTheme()];
  const ring = useRef<THREE.Mesh>(null);
  const grp = useRef<THREE.Group>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (grp.current) grp.current.position.y = Math.sin(t * 0.8 + idx) * 0.15;
    if (ring.current) {
      const k = 1 + Math.sin(t * 2.2) * 0.05;
      ring.current.scale.set(k, k, k);
    }
  });
  const locked = state === "locked";
  const base = locked ? T.lockedIsland : color;
  const done = realm ? realm.checkpoints.filter((c) => c.done).length : 0;
  const total = realm ? realm.checkpoints.length : 0;

  return (
    <group position={pos}>
      <group ref={grp}>
        <group
          onClick={(e) => { e.stopPropagation(); onSelect(); }}
          onPointerOver={() => { document.body.style.cursor = "pointer"; }}
          onPointerOut={() => { document.body.style.cursor = "auto"; }}
        >
          <mesh position={[0, TOP - 0.2, 0]}>
            <cylinderGeometry args={[3.4, 3.0, 0.4, 8]} />
            <meshStandardMaterial color={base} flatShading roughness={0.9} emissive={base} emissiveIntensity={locked ? 0 : 0.12} />
          </mesh>
          <mesh position={[0, -0.9, 0]}>
            <coneGeometry args={[3.0, 2.4, 8]} />
            <meshStandardMaterial color={T.underside} flatShading />
          </mesh>
          {!locked && <Decor theme={theme} color={color} seed={idx + 1} />}
          {locked && (
            <group position={[0, 1.4, 0]}>
              <mesh><boxGeometry args={[0.9, 0.7, 0.5]} /><meshStandardMaterial color="#8a8fa8" flatShading /></mesh>
              <mesh position={[0, 0.55, 0]}><torusGeometry args={[0.28, 0.07, 6, 12, Math.PI]} /><meshStandardMaterial color="#8a8fa8" /></mesh>
            </group>
          )}
        </group>
        {state === "current" && (
          <mesh ref={ring} position={[0, TOP + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[3.45, 3.7, 48]} />
            <meshBasicMaterial color={T.ring} transparent opacity={0.8} />
          </mesh>
        )}
        {state === "cleared" && (
          <>
            <mesh position={[0, TOP + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[3.45, 3.7, 48]} />
              <meshBasicMaterial color={color} />
            </mesh>
            <pointLight position={[0, 4, 0]} intensity={30} distance={12} color={color} />
          </>
        )}
        {selected && (
          <mesh position={[0, TOP + 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[3.8, 3.9, 48]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
          </mesh>
        )}
        {showLabel && <Html zIndexRange={[5, 0]} position={[0, 4.6, 0]} center distanceFactor={14} zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <div style={{ textAlign: "center", whiteSpace: "nowrap", fontFamily: "Inter, sans-serif" }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: locked ? T.labelSub : T.label, textShadow: T.bg === "#bfe2ff" ? "0 1px 6px #fff" : "0 2px 8px #000" }}>{name}</div>
            <div style={{ fontSize: 11, color: locked ? T.labelSub : color, marginTop: 2 }}>
              {locked ? (realm ? "Sealed" : "Not yet forged") : state === "cleared" ? "Cleared" : `${done}/${total} checkpoints`}
            </div>
          </div>
        </Html>}
      </group>
    </group>
  );
}

export function Bridge({ a, b, lit, color }: { a: THREE.Vector3; b: THREE.Vector3; lit: boolean; color: string }) {
  const T = SCENE[useTheme()];
  const stones = useMemo(() => {
    const n = 14;
    return Array.from({ length: n }, (_, i) => {
      const t = (i + 1) / (n + 1);
      return new THREE.Vector3().lerpVectors(a, b, t);
    });
  }, [a, b]);
  return (
    <>
      {stones.map((p, i) => (
        <mesh key={i} position={[p.x, 0.35 + Math.sin(i) * 0.04, p.z]} rotation={[0, i * 0.8, 0]}>
          <boxGeometry args={[0.38, 0.1, 0.38]} />
          <meshStandardMaterial color={lit ? color : T.stone} emissive={lit ? color : "#000"} emissiveIntensity={lit ? 0.7 : 0} />
        </mesh>
      ))}
    </>
  );
}

