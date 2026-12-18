import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import Avatar3D from "./Avatar3D";
import { Island, Bridge, realmPos } from "./WorldScene";
import { REALMS } from "@/lib/journey";
import { DEFAULT_AVATAR } from "@/lib/avatar";

const HERO = { ...DEFAULT_AVATAR, body: "girl" as const, hairStyle: "ponytail" as const, outfit: "armor" as const, accessory: "cape" as const, hairColor: "#6c5ce7" };

// Camera position + look-at target per chapter.
function shots() {
  const p = REALMS.map((_, i) => realmPos(i));
  return [
    { cam: new THREE.Vector3(p[0].x + 2, 9, p[0].z + 30), look: new THREE.Vector3(p[0].x, 1, p[0].z) },
    { cam: new THREE.Vector3(p[0].x - 1.2, 2.6, p[0].z + 6.6), look: new THREE.Vector3(p[0].x, 1.7, p[0].z + 2.5) },
    { cam: new THREE.Vector3(-17, 12, -26), look: new THREE.Vector3(0, 0, -24) },
    { cam: new THREE.Vector3(p[1].x + 3, 5, p[1].z + 11), look: new THREE.Vector3(p[1].x, 1.2, p[1].z) },
    { cam: new THREE.Vector3(p[2].x - 9, 7, p[2].z + 10), look: new THREE.Vector3(p[2].x, 1.5, p[2].z) },
    { cam: new THREE.Vector3(p[4].x + 1, 5, p[4].z + 12), look: new THREE.Vector3(p[4].x, 2.2, p[4].z) },
  ];
}

function Rig({ chapter }: { chapter: number }) {
  const S = useRef(shots()).current;
  const look = useRef(S[0].look.clone());
  useFrame((s, dt) => {
    const t = S[Math.min(chapter, S.length - 1)];
    const k = 1 - Math.exp(-dt * 1.6);
    const sway = Math.sin(s.clock.elapsedTime * 0.25) * 0.6;
    s.camera.position.lerp(new THREE.Vector3(t.cam.x + sway, t.cam.y, t.cam.z), k);
    look.current.lerp(t.look, k);
    s.camera.lookAt(look.current);
  });
  return null;
}

export default function StoryScene({ chapter }: { chapter: number }) {
  const p = REALMS.map((_, i) => realmPos(i));
  const stateFor = (i: number): "locked" | "current" | "cleared" => {
    if (chapter >= 5) return "cleared";
    const cur = chapter === 3 ? 1 : chapter === 4 ? 2 : 0;
    return i < cur ? "cleared" : i === cur ? "current" : "locked";
  };
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [2, 9, -30 + 30], fov: 50 }} gl={{ antialias: false, powerPreference: "low-power" }}
      onCreated={({ scene, camera }) => { scene.fog = new THREE.Fog("#070916", 24, 80); camera.position.set(p[0].x + 2, 9, p[0].z + 30); }}>
      <color attach="background" args={["#070916"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[8, 14, 6]} intensity={1} color="#c7d4ff" />
      <Stars radius={120} depth={60} count={2000} factor={5} fade speed={0.5} />
      {REALMS.map((r, i) => (
        <Island key={r.no} idx={i} realm={undefined} color={r.color} theme={r.theme} name={r.name}
          state={stateFor(i)} selected={false} showLabel={false} onSelect={() => {}} />
      ))}
      {REALMS.slice(0, -1).map((r, i) => (
        <Bridge key={r.no} a={realmPos(i)} b={realmPos(i + 1)} lit={stateFor(i) === "cleared"} color={r.color} />
      ))}
      <group position={[p[0].x, 0.5, p[0].z + 2.5]} scale={1.5}><Avatar3D config={HERO} /></group>
      <Rig chapter={chapter} />
    </Canvas>
  );
}
