import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HOME_R } from "@/lib/world";
import { SCENE, useTheme, type ThemeId } from "@/lib/theme";

const GRASS: Record<ThemeId, string> = { night: "#1f4d52", day: "#7ed07a", dusk: "#3b2a78" };
const PATH: Record<ThemeId, string> = { night: "#3a4688", day: "#f1dfb8", dusk: "#6a4aa8" };

function rng(seed: number) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

function Pine({ x, z, s }: { x: number; z: number; s: number }) {
  const r = useRef<THREE.Group>(null);
  useFrame((st) => { if (r.current) r.current.rotation.z = Math.sin(st.clock.elapsedTime * 1.2 + x) * 0.03; });
  return (
    <group ref={r} position={[x, 0.45, z]} scale={s}>
      <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.1, 0.13, 0.7, 6]} /><meshStandardMaterial color="#5a3d26" flatShading /></mesh>
      <mesh position={[0, 1.2, 0]}><coneGeometry args={[0.55, 1.2, 7]} /><meshStandardMaterial color="#2fa371" flatShading /></mesh>
      <mesh position={[0, 1.9, 0]}><coneGeometry args={[0.4, 0.9, 7]} /><meshStandardMaterial color="#3cc283" flatShading /></mesh>
    </group>
  );
}

export default function HomeIsland() {
  const theme = useTheme();
  const T = SCENE[theme];
  const { trees, flowers, lamps } = useMemo(() => {
    const r = rng(7);
    const trees = Array.from({ length: 22 }, () => {
      const a = r() * Math.PI * 2; const d = 8.6 + r() * 1.8;
      return { x: Math.cos(a) * d, z: Math.sin(a) * d, s: 0.8 + r() * 0.7 };
    }).filter((t) => !(t.z < -7 && Math.abs(t.x) < 3)); // keep the gate clear
    const flowers = Array.from({ length: 46 }, () => {
      const a = r() * Math.PI * 2; const d = 2 + r() * 7.5;
      return { x: Math.cos(a) * d, z: Math.sin(a) * d, c: ["#ff9ec7", "#ffd86b", "#9be7ff", "#ffffff"][Math.floor(r() * 4)] };
    });
    const lamps = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return { x: Math.cos(a) * 4.4, z: Math.sin(a) * 4.4 }; });
    return { trees, flowers, lamps };
  }, []);

  return (
    <group>
      <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[HOME_R, HOME_R - 0.6, 0.5, 40]} /><meshStandardMaterial color={GRASS[theme]} roughness={0.9} flatShading /></mesh>
      <mesh position={[0, -2.3, 0]}><coneGeometry args={[HOME_R - 0.6, 4.6, 14]} /><meshStandardMaterial color={T.underside} flatShading /></mesh>
      {/* plaza + paths */}
      <mesh position={[0, 0.47, 3.2]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[3.4, 36]} /><meshStandardMaterial color={PATH[theme]} roughness={0.9} /></mesh>
      <mesh position={[0, 0.47, -5.5]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.2, 13]} /><meshStandardMaterial color={PATH[theme]} roughness={0.9} /></mesh>
      {trees.map((t, i) => <Pine key={i} {...t} />)}
      {flowers.map((f, i) => <mesh key={i} position={[f.x, 0.55, f.z]}><sphereGeometry args={[0.1, 6, 6]} /><meshBasicMaterial color={f.c} /></mesh>)}
      {lamps.map((l, i) => (
        <group key={i} position={[l.x, 0.45, l.z]}>
          <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.04, 0.05, 1.4, 6]} /><meshStandardMaterial color="#2b3150" /></mesh>
          <mesh position={[0, 1.5, 0]}><sphereGeometry args={[0.16, 10, 8]} /><meshBasicMaterial color="#ffe9a0" /></mesh>
          {theme !== "day" && <pointLight position={[0, 1.5, 0]} intensity={2.5} distance={4} color="#ffd98a" />}
        </group>
      ))}
    </group>
  );
}
