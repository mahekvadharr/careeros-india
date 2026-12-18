import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Stars, Html } from "@react-three/drei";
import * as THREE from "three";
import Avatar3D from "./Avatar3D";
import type { AvatarConfig } from "@/lib/avatar";
import { REALMS, type Realm } from "@/lib/journey";

type Props = {
  realms: Realm[];
  currentNo: number;
  allCleared: boolean;
  avatar: AvatarConfig;
  selectedNo: number | null;
  onSelect: (no: number) => void;
};

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function realmPos(i: number) {
  return new THREE.Vector3(Math.sin(i * 1.15) * 7.5, 0, -i * 11);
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
  const base = locked ? "#3d4780" : color;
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
            <meshStandardMaterial color="#262e5c" flatShading />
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
            <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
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
        {showLabel && <Html position={[0, 4.6, 0]} center distanceFactor={14} zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <div style={{ textAlign: "center", whiteSpace: "nowrap", fontFamily: "Inter, sans-serif" }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: locked ? "#8a8fa8" : "#fff", textShadow: "0 2px 8px #000" }}>{name}</div>
            <div style={{ fontSize: 11, color: locked ? "#6b7090" : color, marginTop: 2 }}>
              {locked ? "Sealed" : state === "cleared" ? "Cleared" : `${done}/${total} checkpoints`}
            </div>
          </div>
        </Html>}
      </group>
    </group>
  );
}

export function Bridge({ a, b, lit, color }: { a: THREE.Vector3; b: THREE.Vector3; lit: boolean; color: string }) {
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
          <meshStandardMaterial color={lit ? color : "#3d4780"} emissive={lit ? color : "#000"} emissiveIntensity={lit ? 0.7 : 0} />
        </mesh>
      ))}
    </>
  );
}

function Hero({ avatar, targetIdx, count }: { avatar: AvatarConfig; targetIdx: number; count: number }) {
  const group = useRef<THREE.Group>(null);
  const t = useRef(targetIdx);
  const walking = useRef(false);
  const { camera, controls } = useThree();
  const prev = useRef<THREE.Vector3 | null>(null);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(Array.from({ length: Math.max(count, 2) }, (_, i) => realmPos(i)), false, "catmullrom", 0.3), [count]);
  const faceY = useRef(0);

  useFrame((_, dt) => {
    const diff = targetIdx - t.current;
    walking.current = Math.abs(diff) > 0.01;
    if (walking.current) t.current += Math.sign(diff) * Math.min(Math.abs(diff), dt * 0.9);
    const u = count > 1 ? t.current / (count - 1) : 0;
    const p = curve.getPoint(Math.min(1, Math.max(0, u)));
    const tan = curve.getTangent(Math.min(1, Math.max(0, u)));
    if (group.current) {
      // stand slightly in front of the island centre so the castle/decor isn't covered
      group.current.position.set(p.x, TOP + 0.05, p.z + 2.5);
      if (walking.current) faceY.current = Math.atan2(tan.x * Math.sign(diff), tan.z * Math.sign(diff));
      else faceY.current = THREE.MathUtils.lerp(faceY.current, 0, 0.05);
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, faceY.current, 0.15);
    }
    const c = controls as unknown as { target: THREE.Vector3; update: () => void } | null;
    if (!c || !group.current) return;
    const tp = group.current.position;
    if (!prev.current) {
      prev.current = tp.clone();
      c.target.set(tp.x, tp.y + 1.6, tp.z - 2);
      camera.position.set(tp.x, tp.y + 4.6, tp.z + 8.2);
      c.update();
      return;
    }
    const d = tp.clone().sub(prev.current);
    camera.position.add(d);
    c.target.add(d);
    prev.current.copy(tp);
    c.update();
  });

  return (
    <group ref={group}>
      <group scale={1.5}><Avatar3D config={avatar} walkRef={walking} /></group>
    </group>
  );
}

export default function WorldScene({ realms, currentNo, allCleared, avatar, selectedNo, onSelect }: Props) {
  const count = REALMS.length;
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 7, 12], fov: 45 }} gl={{ antialias: false, powerPreference: "low-power" }}
      onCreated={({ scene }) => { scene.fog = new THREE.Fog("#0a0d18", 18, 60); }}>
      <color attach="background" args={["#0a0d18"]} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[8, 14, 6]} intensity={1} color="#bcd0ff" />
      <Stars radius={90} depth={40} count={1400} factor={4} fade speed={0.5} />

      {REALMS.map((r, i) => {
        const realm = realms.find((x) => x.level_no === r.no);
        const cleared = !!realm && realm.checkpoints.length > 0 && realm.checkpoints.every((c) => c.done);
        const state = cleared ? "cleared" : r.no === currentNo && !allCleared ? "current" : r.no < currentNo ? "cleared" : "locked";
        return (
          <Island key={r.no} idx={i} realm={realm} color={r.color} theme={r.theme} name={r.name}
            state={state} selected={selectedNo === r.no} showLabel={r.no <= currentNo + 1 || allCleared} onSelect={() => onSelect(r.no)} />
        );
      })}
      {REALMS.slice(0, -1).map((r, i) => (
        <Bridge key={r.no} a={realmPos(i)} b={realmPos(i + 1)} lit={r.no < currentNo || allCleared} color={r.color} />
      ))}

      <Hero avatar={avatar} targetIdx={Math.min(currentNo, count) - 1} count={count} />
      <OrbitControls makeDefault enablePan={false} minDistance={4} maxDistance={18} minPolarAngle={Math.PI / 6} maxPolarAngle={Math.PI / 2.2} />
    </Canvas>
  );
}
