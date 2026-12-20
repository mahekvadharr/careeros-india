import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import { SCENE, useTheme } from "@/lib/theme";

function Clouds({ spread = 60 }: { spread?: number }) {
  const g = useRef<THREE.Group>(null);
  const items = useMemo(() => Array.from({ length: 16 }, (_, i) => ({
    x: (Math.random() - 0.5) * spread * 1.6, y: 6 + Math.random() * 14, z: -Math.random() * 90 + 10,
    s: 1.2 + Math.random() * 2.2, sp: 0.15 + Math.random() * 0.25, i,
  })), [spread]);
  useFrame((s) => {
    if (!g.current) return;
    g.current.children.forEach((c, i) => { c.position.x = items[i].x + Math.sin(s.clock.elapsedTime * items[i].sp * 0.4 + i) * 3; });
  });
  return (
    <group ref={g}>
      {items.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]} scale={c.s}>
          {[[0, 0, 0, 1], [1, -0.1, 0.1, 0.8], [-1, -0.15, 0, 0.75], [0.4, 0.35, 0, 0.7]].map(([x, y, z, r], k) => (
            <mesh key={k} position={[x, y, z]}><sphereGeometry args={[r, 10, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.85} fog={false} /></mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// Shared sky, fog and lighting that follow the user's chosen theme.
export default function SceneSky({ stars = 1500, fogNear, fogFar }: { stars?: number; fogNear?: number; fogFar?: number }) {
  const t = SCENE[useTheme()];
  return (
    <>
      <color attach="background" args={[t.bg]} />
      <fog attach="fog" args={[t.fog, fogNear ?? t.fogNear, fogFar ?? t.fogFar]} />
      <ambientLight intensity={t.ambient} />
      <directionalLight position={[8, 14, 6]} intensity={t.dirI} color={t.dir} />
      {t.stars && <Stars radius={110} depth={50} count={stars} factor={4.5} fade speed={0.5} />}
      {t.clouds && <Clouds />}
    </>
  );
}
