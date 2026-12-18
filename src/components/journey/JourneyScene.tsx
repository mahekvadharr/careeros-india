import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import type { Checkpoint } from "@/lib/journey";

type Props = {
  checkpoints: Checkpoint[];
  accent: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

// Deterministic pseudo-random so SSR/CSR and re-renders are stable.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function pathPoints(n: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1);
    pts.push(new THREE.Vector3(Math.sin(t * Math.PI * 2.2) * 3.2, 0, 4 - t * 12));
  }
  return pts;
}

function Mountains() {
  const items = useMemo(() => {
    const r = rng(42);
    return Array.from({ length: 22 }, () => {
      const side = r() > 0.5 ? 1 : -1;
      return {
        x: side * (6 + r() * 9),
        z: 6 - r() * 24,
        h: 2 + r() * 4.5,
        w: 1.2 + r() * 2,
      };
    });
  }, []);
  return (
    <>
      {items.map((m, i) => (
        <mesh key={i} position={[m.x, m.h / 2 - 0.2, m.z]}>
          <coneGeometry args={[m.w, m.h, 5]} />
          <meshStandardMaterial color="#141a33" flatShading roughness={1} />
        </mesh>
      ))}
    </>
  );
}

function Crystal({
  position, done, current, selected, accent, onClick,
}: {
  position: THREE.Vector3; done: boolean; current: boolean; selected: boolean; accent: string; onClick: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.rotation.y += 0.01;
    ref.current.position.y = 0.9 + Math.sin(s.clock.elapsedTime * 1.5 + position.x) * 0.08;
  });
  const color = done ? accent : current ? "#ffffff" : "#3a4268";
  return (
    <group position={[position.x, 0, position.z]}>
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[0.7, 0.85, 0.24, 8]} />
        <meshStandardMaterial color="#1b2142" roughness={0.9} />
      </mesh>
      <mesh
        ref={ref}
        position={[0, 0.9, 0]}
        scale={selected ? 1.25 : 1}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={() => { document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { document.body.style.cursor = "auto"; }}
      >
        <octahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={done ? 0.9 : current ? 0.6 : 0.08}
          flatShading
          roughness={0.35}
        />
      </mesh>
      {(done || current) && <pointLight position={[0, 1.4, 0]} intensity={done ? 8 : 5} distance={4} color={done ? accent : "#ffffff"} />}
    </group>
  );
}

function Hero({ position, accent }: { position: THREE.Vector3; accent: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (ref.current) ref.current.position.y = 1.9 + Math.sin(s.clock.elapsedTime * 2) * 0.06;
  });
  return (
    <group ref={ref} position={[position.x + 0.9, 1.9, position.z]}>
      <mesh position={[0, 0, 0]}>
        <capsuleGeometry args={[0.2, 0.45, 4, 8]} />
        <meshStandardMaterial color="#e9e4d6" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <coneGeometry args={[0.26, 0.4, 6]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.35} flatShading />
      </mesh>
    </group>
  );
}

function Castle({ position, unlocked, accent }: { position: THREE.Vector3; unlocked: boolean; accent: string }) {
  const c = unlocked ? accent : "#2a3052";
  return (
    <group position={[position.x, 0, position.z - 2.2]}>
      <mesh position={[0, 1.2, 0]}><boxGeometry args={[1.6, 2.4, 1.6]} /><meshStandardMaterial color="#1b2142" flatShading /></mesh>
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[x, 1.8, 0]}><cylinderGeometry args={[0.28, 0.32, 3.2, 6]} /><meshStandardMaterial color="#232a52" flatShading /></mesh>
      ))}
      <mesh position={[0, 2.9, 0]}><coneGeometry args={[0.9, 1.1, 4]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={unlocked ? 0.8 : 0.1} flatShading /></mesh>
      {unlocked && <pointLight position={[0, 3.4, 0]} intensity={14} distance={9} color={accent} />}
    </group>
  );
}

function Trail({ points, doneUpTo, accent }: { points: THREE.Vector3[]; doneUpTo: number; accent: string }) {
  const stones = useMemo(() => {
    if (points.length < 2) return [];
    const curve = new THREE.CatmullRomCurve3(points);
    const total = 70;
    return Array.from({ length: total }, (_, i) => {
      const t = i / (total - 1);
      const p = curve.getPoint(t);
      return { p, t };
    });
  }, [points]);
  const frac = points.length > 1 ? doneUpTo / (points.length - 1) : 0;
  return (
    <>
      {stones.map(({ p, t }, i) => (
        <mesh key={i} position={[p.x, 0.04, p.z]} rotation={[0, i * 0.7, 0]}>
          <boxGeometry args={[0.28, 0.06, 0.28]} />
          <meshStandardMaterial
            color={t <= frac ? accent : "#2a3052"}
            emissive={t <= frac ? accent : "#000000"}
            emissiveIntensity={t <= frac ? 0.6 : 0}
          />
        </mesh>
      ))}
    </>
  );
}

export default function JourneyScene({ checkpoints, accent, selectedId, onSelect }: Props) {
  const list = checkpoints.length ? checkpoints : [];
  const pts = useMemo(() => pathPoints(Math.max(list.length, 2)), [list.length]);
  const currentIdx = list.findIndex((c) => !c.done);
  const doneCount = list.filter((c) => c.done).length;
  const heroIdx = currentIdx === -1 ? Math.max(0, list.length - 1) : currentIdx;
  const heroPos = pts[Math.min(heroIdx, pts.length - 1)];
  const allDone = list.length > 0 && currentIdx === -1;

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 7.5, 11], fov: 45 }}
      gl={{ antialias: false, powerPreference: "low-power" }}
      onCreated={({ scene }) => { scene.fog = new THREE.Fog("#0a0a14", 12, 34); }}
    >
      <color attach="background" args={["#0a0a14"]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 10, 4]} intensity={0.9} color="#9fb4ff" />
      <Stars radius={60} depth={30} count={900} factor={3} fade speed={0.4} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -2]}>
        <circleGeometry args={[26, 40]} />
        <meshStandardMaterial color="#0e1228" roughness={1} />
      </mesh>

      <Mountains />
      <Trail points={pts} doneUpTo={doneCount} accent={accent} />

      {list.map((c, i) => (
        <Crystal
          key={c.id}
          position={pts[i]}
          done={c.done}
          current={i === currentIdx}
          selected={selectedId === c.id}
          accent={accent}
          onClick={() => onSelect(c.id)}
        />
      ))}

      {list.length > 0 && <Hero position={heroPos} accent={accent} />}
      <Castle position={pts[pts.length - 1]} unlocked={allDone} accent={accent} />

      <OrbitControls
        enablePan={false}
        minDistance={7}
        maxDistance={16}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 2.3}
        target={[0, 0.5, -2]}
        autoRotate={false}
      />
    </Canvas>
  );
}
