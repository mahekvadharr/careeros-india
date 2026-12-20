import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { LANDMARKS, type Landmark, type LandmarkKey } from "@/lib/world";
import { SCENE, useTheme } from "@/lib/theme";
import { playSfx } from "@/lib/sfx";

const M = ({ c, e, ei = 0, r = 0.6, t, o }: { c: string; e?: string; ei?: number; r?: number; t?: boolean; o?: number }) => (
  <meshStandardMaterial color={c} emissive={e ?? "#000"} emissiveIntensity={ei} roughness={r} flatShading transparent={t} opacity={o ?? 1} />
);

function Spin({ speed = 1, axis = "y", children, pos }: { speed?: number; axis?: "x" | "y" | "z"; children: React.ReactNode; pos?: [number, number, number] }) {
  const r = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (r.current) r.current.rotation[axis] += dt * speed; });
  return <group ref={r} position={pos}>{children}</group>;
}
function Bob({ amp = 0.15, speed = 1.4, children, pos }: { amp?: number; speed?: number; children: React.ReactNode; pos: [number, number, number] }) {
  const r = useRef<THREE.Group>(null);
  useFrame((s) => { if (r.current) r.current.position.y = pos[1] + Math.sin(s.clock.elapsedTime * speed + pos[0]) * amp; });
  return <group ref={r} position={pos}>{children}</group>;
}

function Citadel({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[2.2, 2.4, 0.4, 10]} /><M c="#2a3263" /></mesh>
      <mesh position={[0, 1.7, 0]}><cylinderGeometry args={[1.3, 1.5, 2.6, 10]} /><M c="#232a52" /></mesh>
      <mesh position={[0, 3.3, 0]}><sphereGeometry args={[1.35, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={c} e={c} ei={0.6} r={0.3} /></mesh>
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <group key={i} position={[Math.cos(a) * 1.9, 0, Math.sin(a) * 1.9]}>
            <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.28, 0.34, 2, 8]} /><M c="#2b3366" /></mesh>
            <mesh position={[0, 2.5, 0]}><coneGeometry args={[0.42, 0.7, 8]} /><M c={c} e={c} ei={0.4} /></mesh>
          </group>
        );
      })}
      <mesh position={[0, 4.6, 0]}><cylinderGeometry args={[0.03, 0.03, 1.3, 6]} /><M c="#ddd" /></mesh>
      <Bob pos={[0.35, 5.0, 0]} amp={0.04} speed={3}><mesh><boxGeometry args={[0.7, 0.4, 0.02]} /><M c="#ff6b6b" e="#ff6b6b" ei={0.3} /></mesh></Bob>
      <pointLight position={[0, 4, 0]} intensity={14} distance={10} color={c} />
    </group>
  );
}

function Gate({ c }: { c: string }) {
  return (
    <group>
      {[-1.9, 1.9].map((x) => <mesh key={x} position={[x, 2.2, 0]}><boxGeometry args={[0.6, 4.4, 0.7]} /><M c="#2b3366" /></mesh>)}
      <mesh position={[0, 4.4, 0]}><torusGeometry args={[1.9, 0.32, 10, 28, Math.PI]} /><M c="#3a4486" /></mesh>
      <mesh position={[0, 2.4, 0]}><circleGeometry args={[1.75, 32]} /><meshBasicMaterial color={c} transparent opacity={0.28} side={THREE.DoubleSide} /></mesh>
      <Spin speed={0.9} axis="z" pos={[0, 2.4, 0.02]}><mesh><torusGeometry args={[1.45, 0.07, 8, 40]} /><meshBasicMaterial color={c} /></mesh></Spin>
      <Spin speed={-1.5} axis="z" pos={[0, 2.4, 0.03]}><mesh><torusGeometry args={[1.0, 0.06, 8, 40]} /><meshBasicMaterial color="#ffffff" /></mesh></Spin>
      <Spin speed={2.2} axis="z" pos={[0, 2.4, 0.04]}><mesh><torusGeometry args={[0.55, 0.05, 8, 40]} /><meshBasicMaterial color={c} /></mesh></Spin>
      <pointLight position={[0, 2.4, 1.2]} intensity={16} distance={9} color={c} />
    </group>
  );
}

function Oracle({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[1.3, 1.5, 0.5, 8]} /><M c="#2a3263" /></mesh>
      <mesh position={[0, 2.6, 0]}><cylinderGeometry args={[0.65, 0.95, 4.4, 8]} /><M c="#232a52" /></mesh>
      <mesh position={[0, 5.0, 0]}><cylinderGeometry args={[1.0, 0.7, 0.4, 8]} /><M c="#3a4486" /></mesh>
      <Bob pos={[0, 6.1, 0]} amp={0.18}><mesh><sphereGeometry args={[0.6, 20, 16]} /><M c={c} e={c} ei={1.2} r={0.2} /></mesh></Bob>
      <Spin speed={1.6} pos={[0, 6.1, 0]}>
        <mesh position={[1.1, 0, 0]}><sphereGeometry args={[0.13, 10, 8]} /><meshBasicMaterial color="#fff" /></mesh>
        <mesh position={[-1.1, 0.2, 0]}><sphereGeometry args={[0.1, 10, 8]} /><meshBasicMaterial color={c} /></mesh>
      </Spin>
      <pointLight position={[0, 6.1, 0]} intensity={20} distance={12} color={c} />
    </group>
  );
}

function StarChart({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[1.6, 1.8, 1.4, 12]} /><M c="#2a3263" /></mesh>
      <mesh position={[0, 1.4, 0]}><sphereGeometry args={[1.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#8fa4d8" r={0.3} /></mesh>
      <mesh position={[0.5, 2.6, 0.9]} rotation={[-0.9, 0.35, 0]}><cylinderGeometry args={[0.14, 0.22, 2, 10]} /><M c="#e6e6ef" r={0.3} /></mesh>
      <Spin speed={0.6} pos={[0, 4.6, 0]}>
        <mesh><torusGeometry args={[0.8, 0.05, 8, 32]} /><meshBasicMaterial color={c} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.8, 0.05, 8, 32]} /><meshBasicMaterial color="#fff" /></mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.8, 0.05, 8, 32]} /><meshBasicMaterial color={c} /></mesh>
      </Spin>
      <mesh position={[0, 4.6, 0]}><sphereGeometry args={[0.22, 12, 10]} /><M c={c} e={c} ei={1.2} /></mesh>
      <pointLight position={[0, 4.6, 0]} intensity={10} distance={8} color={c} />
    </group>
  );
}

function Quests({ c }: { c: string }) {
  const notes = ["#ffd86b", "#ff9aa2", "#9be7ff", "#b5ead7", "#ffdac1", "#c7ceea"];
  return (
    <group>
      {[-1.2, 1.2].map((x) => <mesh key={x} position={[x, 1.2, 0]}><cylinderGeometry args={[0.1, 0.12, 2.4, 6]} /><M c="#5a3d26" /></mesh>)}
      <mesh position={[0, 2.0, 0]}><boxGeometry args={[3, 1.9, 0.15]} /><M c="#7a5230" /></mesh>
      {notes.map((n, i) => <mesh key={i} position={[-1 + (i % 3) * 1, 1.65 + Math.floor(i / 3) * 0.7, 0.1]} rotation={[0, 0, (i % 2 ? 1 : -1) * 0.08]}><boxGeometry args={[0.7, 0.5, 0.02]} /><meshBasicMaterial color={n} /></mesh>)}
      <Bob pos={[0, 3.6, 0]} amp={0.2} speed={2.2}>
        <mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.13, 0.1, 0.5, 8]} /><M c={c} e={c} ei={1} /></mesh>
        <mesh position={[0, -0.28, 0]}><sphereGeometry args={[0.11, 10, 8]} /><M c={c} e={c} ei={1} /></mesh>
      </Bob>
      <pointLight position={[0, 3.6, 0.8]} intensity={8} distance={6} color={c} />
    </group>
  );
}

function Armory({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.8, 0]}><boxGeometry args={[2.6, 1.6, 2.2]} /><M c="#d8c9a8" /></mesh>
      <mesh position={[0, 2.2, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[2.2, 1.4, 4]} /><M c="#c0392b" /></mesh>
      <mesh position={[1.9, 0.4, 1.2]}><boxGeometry args={[0.9, 0.35, 0.5]} /><M c="#4a5070" r={0.3} /></mesh>
      <mesh position={[1.9, 0.12, 1.2]}><cylinderGeometry args={[0.3, 0.35, 0.25, 8]} /><M c="#5a3d26" /></mesh>
      <Bob pos={[-1.9, 1.6, 1.2]} amp={0.1}>
        <mesh><boxGeometry args={[0.12, 1.3, 0.05]} /><M c="#e6e6ef" e={c} ei={0.4} r={0.2} /></mesh>
        <mesh position={[0, -0.5, 0]}><boxGeometry args={[0.5, 0.1, 0.1]} /><M c={c} /></mesh>
      </Bob>
      <mesh position={[0, 1.0, 1.15]}><circleGeometry args={[0.5, 20]} /><meshBasicMaterial color={c} /></mesh>
      <pointLight position={[0, 1.2, 1.8]} intensity={8} distance={6} color={c} />
    </group>
  );
}

function Lens({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.7, 1.0, 1, 8]} /><M c="#2a3263" /></mesh>
      <Bob pos={[0, 2.2, 0]} amp={0.12}>
        <mesh><sphereGeometry args={[1, 24, 18]} /><meshStandardMaterial color={c} transparent opacity={0.35} roughness={0.1} emissive={c} emissiveIntensity={0.25} /></mesh>
        <mesh><sphereGeometry args={[0.42, 16, 12]} /><meshBasicMaterial color="#ffffff" /></mesh>
        <mesh position={[0, 0, 0.3]}><sphereGeometry args={[0.2, 12, 10]} /><meshBasicMaterial color="#14141c" /></mesh>
      </Bob>
      <Spin speed={1} pos={[0, 2.2, 0]}><mesh rotation={[Math.PI / 2.4, 0, 0]}><torusGeometry args={[1.35, 0.045, 8, 40]} /><meshBasicMaterial color={c} /></mesh></Spin>
      <pointLight position={[0, 2.2, 0]} intensity={10} distance={8} color={c} />
    </group>
  );
}

function Arena({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[2.4, 2.4, 0.12, 28]} /><M c="#c9b48a" /></mesh>
      <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[2.6, 2.7, 1.3, 28, 1, true]} /><meshStandardMaterial color="#e0cda3" side={THREE.DoubleSide} flatShading /></mesh>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        return <group key={i} position={[Math.cos(a) * 2.7, 0, Math.sin(a) * 2.7]}>
          <mesh position={[0, 1.6, 0]}><cylinderGeometry args={[0.04, 0.04, 2.2, 6]} /><M c="#ddd" /></mesh>
          <mesh position={[0.3, 2.4, 0]}><boxGeometry args={[0.6, 0.35, 0.02]} /><M c={c} e={c} ei={0.4} /></mesh>
        </group>;
      })}
      <Spin speed={1.2} axis="y" pos={[0, 2.4, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.1, 0.12, 10, 36, Math.PI * 1.5]} /><M c={c} e={c} ei={0.9} /></mesh>
      </Spin>
      <pointLight position={[0, 2.4, 0]} intensity={10} distance={7} color={c} />
    </group>
  );
}

function Hall({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.2, 0]}><boxGeometry args={[3.4, 0.4, 2.4]} /><M c="#c9b48a" /></mesh>
      {[-1.3, -0.65, 0, 0.65, 1.3].map((x) => <mesh key={x} position={[x, 1.4, 0.9]}><cylinderGeometry args={[0.14, 0.16, 2, 10]} /><M c="#efe6d0" /></mesh>)}
      <mesh position={[0, 2.7, 0]} rotation={[0, 0, 0]}><boxGeometry args={[3.6, 0.35, 2.6]} /><M c="#e0cda3" /></mesh>
      <mesh position={[0, 3.25, 0]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[1.5, 2.6, 3]} /><M c="#efe6d0" /></mesh>
      <Spin speed={1.1} pos={[0, 4.4, 0]}>
        <mesh><cylinderGeometry args={[0.28, 0.14, 0.4, 10]} /><M c="#f5c542" e="#f5c542" ei={0.6} r={0.2} /></mesh>
        <mesh position={[0, -0.28, 0]}><cylinderGeometry args={[0.06, 0.06, 0.2, 6]} /><M c="#f5c542" /></mesh>
      </Spin>
      <pointLight position={[0, 4.4, 0.5]} intensity={8} distance={7} color={c} />
    </group>
  );
}

function Mailbox({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.08, 0.1, 1.4, 6]} /><M c="#5a3d26" /></mesh>
      <mesh position={[0, 1.6, 0]}><boxGeometry args={[0.9, 0.55, 0.6]} /><M c={c} e={c} ei={0.2} /></mesh>
      <mesh position={[0.55, 1.85, 0]}><boxGeometry args={[0.05, 0.4, 0.05]} /><M c="#ff4444" /></mesh>
      <Bob pos={[0, 2.7, 0]} amp={0.2} speed={2}><mesh><boxGeometry args={[0.5, 0.35, 0.04]} /><meshBasicMaterial color="#ffffff" /></mesh></Bob>
    </group>
  );
}

const MODELS: Record<LandmarkKey, (p: { c: string }) => React.ReactElement> = {
  citadel: Citadel, gate: Gate, oracle: Oracle, starchart: StarChart, quests: Quests, armory: Armory, lens: Lens, arena: Arena, hall: Hall, mailbox: Mailbox,
};

function LandmarkView({ lm, active, onNavigate }: { lm: Landmark; active: boolean; onNavigate: (route: string) => void }) {
  const g = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const T = SCENE[useTheme()];
  const Model = MODELS[lm.key];
  useFrame((_, dt) => {
    if (!g.current) return;
    const target = hover || active ? 1.1 : 1;
    const k = 1 - Math.exp(-dt * 10);
    g.current.scale.setScalar(THREE.MathUtils.lerp(g.current.scale.x, target, k));
  });
  return (
    <group position={[lm.x, 0.45, lm.z]}>
      <group
        ref={g}
        onClick={(e) => { e.stopPropagation(); playSfx("click"); onNavigate(lm.route); }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); playSfx("hover"); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = "auto"; }}
      >
        <Model c={lm.color} />
      </group>
      <Html zIndexRange={[5, 0]} position={[0, lm.key === "oracle" ? 7.6 : lm.key === "citadel" ? 6.2 : lm.key === "gate" ? 6 : 4.8, 0]} center distanceFactor={16} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap", fontFamily: "Inter, sans-serif", transform: hover || active ? "scale(1.15)" : "scale(1)", transition: "transform .2s" }}>
          <div style={{ display: "inline-block", padding: "4px 12px", borderRadius: 999, background: hover || active ? lm.color : "rgba(10,12,30,0.62)", color: hover || active ? "#10122a" : "#fff", fontWeight: 700, fontSize: 13, backdropFilter: "blur(6px)", border: `1px solid ${lm.color}88` }}>
            {lm.name}
          </div>
          {(hover || active) && <div style={{ fontSize: 11, marginTop: 3, color: T.label, textShadow: T.bg === "#bfe2ff" ? "0 1px 4px #fff" : "0 1px 6px #000" }}>{lm.sub} · {lm.blurb}</div>}
        </div>
      </Html>
    </group>
  );
}

export default function Landmarks({ activeKey, onNavigate }: { activeKey: LandmarkKey | null; onNavigate: (route: string) => void }) {
  return (
    <>
      {LANDMARKS.map((lm) => <LandmarkView key={lm.key} lm={lm} active={activeKey === lm.key} onNavigate={onNavigate} />)}
    </>
  );
}
