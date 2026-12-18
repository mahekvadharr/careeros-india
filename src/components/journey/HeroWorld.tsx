import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import Avatar3D from "./Avatar3D";
import { DEFAULT_AVATAR } from "@/lib/avatar";

function Rig() {
  useFrame((s) => {
    const t = s.clock.elapsedTime * 0.22;
    s.camera.position.set(Math.sin(t) * 3.2, 2.6, 8.8 + Math.cos(t) * 0.8);
    s.camera.lookAt(0, 0.7, 0);
  });
  return null;
}

function Island() {
  const g = useRef<THREE.Group>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (g.current) g.current.position.y = -0.6 + Math.sin(t * 0.9) * 0.15;
  });
  const trees = [[-1.8, 0.2], [1.9, -0.2], [-1.0, -1.6], [1.3, -1.5], [-2.0, -1.0], [2.1, 0.8]];
  return (
    <group ref={g} position={[0, -0.6, 0]}>
      <mesh position={[0, -0.15, 0]}><cylinderGeometry args={[2.8, 2.4, 0.4, 8]} /><meshStandardMaterial color="#2fa37a" flatShading /></mesh>
      <mesh position={[0, -1.6, 0]}><coneGeometry args={[2.4, 2.6, 8]} /><meshStandardMaterial color="#1a1f3d" flatShading /></mesh>
      {trees.map(([x, z], i) => (
        <group key={i} position={[x, 0.05, z]}>
          <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.06, 0.08, 0.4, 5]} /><meshStandardMaterial color="#5a3d26" flatShading /></mesh>
          <mesh position={[0, 0.7, 0]}><coneGeometry args={[0.38, 0.8, 6]} /><meshStandardMaterial color="#27ae7a" flatShading /></mesh>
        </group>
      ))}
      <group position={[0, 0.05, -0.2]}>
        <mesh position={[0, 0.9, 0]}><boxGeometry args={[1.2, 1.8, 1.1]} /><meshStandardMaterial color="#232a52" flatShading /></mesh>
        <mesh position={[0, 2.2, 0]}><coneGeometry args={[0.85, 1, 4]} /><meshStandardMaterial color="#c6a15b" emissive="#c6a15b" emissiveIntensity={0.7} flatShading /></mesh>
        <pointLight position={[0, 2.8, 0]} intensity={18} distance={9} color="#c6a15b" />
      </group>
      <group position={[0, 0.05, 1.7]} scale={0.95}><Avatar3D config={{ ...DEFAULT_AVATAR, accessory: "cape", hairStyle: "spiky", outfit: "armor" }} /></group>
    </group>
  );
}

export default function HeroWorld() {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 2.6, 7.5], fov: 42 }} gl={{ antialias: true, powerPreference: "low-power" }}>
      <color attach="background" args={["#0a0d18"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 5]} intensity={1.1} color="#bcd0ff" />
      <Stars radius={40} depth={20} count={700} factor={3} fade speed={0.6} />
      <Rig />
      <Island />
    </Canvas>
  );
}
