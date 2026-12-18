import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useTheme, type ThemeId } from "@/lib/theme";

const PAL: Record<ThemeId, { c1: string; c2: string; k1: number; k2: number; star: string; starO: number; cr1: string; cr2: string; crO: number }> = {
  night: { c1: "#c7a15c", c2: "#2e52bf", k1: 0.16, k2: 0.30, star: "#cfd8ff", starO: 0.8, cr1: "#c6a15b", cr2: "#3a5bd9", crO: 0.35 },
  day:   { c1: "#ffb3d1", c2: "#8fc6ff", k1: 0.35, k2: 0.40, star: "#ffffff", starO: 0.0, cr1: "#ff8fb8", cr2: "#7fb2ff", crO: 0.35 },
  dusk:  { c1: "#ff6bb5", c2: "#6a4cff", k1: 0.22, k2: 0.38, star: "#ffd9f3", starO: 0.85, cr1: "#ff6bb5", cr2: "#8f6bff", crO: 0.4 },
};

function Aurora({ theme }: { theme: ThemeId }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uK1: { value: 0.16 }, uK2: { value: 0.3 } }), []);
  useFrame((s) => {
    if (!mat.current) return;
    const u = mat.current.uniforms; const p = PAL[theme];
    u.uTime.value = s.clock.elapsedTime;
    u.uC1.value.set(p.c1); u.uC2.value.set(p.c2); u.uK1.value = p.k1; u.uK2.value = p.k2;
  });
  return (
    <mesh position={[0, 0, -30]} scale={[90, 50, 1]}>
      <planeGeometry args={[1, 1, 1, 1]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        vertexShader={`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
        fragmentShader={`
          varying vec2 vUv; uniform float uTime; uniform vec3 uC1; uniform vec3 uC2; uniform float uK1; uniform float uK2;
          void main(){
            vec2 p = vUv;
            float w1 = sin(p.x*6.0 + uTime*0.25) * 0.5 + 0.5;
            float w2 = sin(p.x*3.0 - uTime*0.18 + 1.5) * 0.5 + 0.5;
            float band1 = smoothstep(0.55, 0.0, abs(p.y - (0.62 + w1*0.12)));
            float band2 = smoothstep(0.45, 0.0, abs(p.y - (0.35 + w2*0.1)));
            vec3 col = uC1 * band1 * uK1 + uC2 * band2 * uK2;
            gl_FragColor = vec4(col, (band1 + band2) * 0.5);
          }
        `}
      />
    </mesh>
  );
}

function Stars({ pointer, theme }: { pointer: React.MutableRefObject<{ x: number; y: number }>; theme: ThemeId }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const n = 1400;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = (Math.random() - 0.5) * 120;
      a[i * 3 + 1] = (Math.random() - 0.5) * 70;
      a[i * 3 + 2] = -Math.random() * 60;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    return g;
  }, []);
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.rotation.z = s.clock.elapsedTime * 0.006;
    ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, -pointer.current.x * 2.5, 0.04);
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, -pointer.current.y * 1.5, 0.04);
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.16} color={PAL[theme].star} transparent opacity={PAL[theme].starO} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function Crystals({ pointer, theme }: { pointer: React.MutableRefObject<{ x: number; y: number }>; theme: ThemeId }) {
  const group = useRef<THREE.Group>(null);
  const items = useMemo(
    () => Array.from({ length: 9 }, (_, i) => ({
      x: (Math.random() - 0.5) * 40,
      y: (Math.random() - 0.5) * 20,
      z: -6 - Math.random() * 18,
      s: 0.4 + Math.random() * 0.9,
      sp: 0.2 + Math.random() * 0.4,
      gold: i % 3 === 0,
    })),
    [],
  );
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (!group.current) return;
    group.current.children.forEach((c, i) => {
      c.rotation.x = t * items[i].sp;
      c.rotation.y = t * items[i].sp * 0.7;
      c.position.y = items[i].y + Math.sin(t * 0.4 + i) * 0.8;
    });
    group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, -pointer.current.x * 1.5, 0.03);
  });
  return (
    <group ref={group}>
      {items.map((it, i) => (
        <mesh key={i} position={[it.x, it.y, it.z]} scale={it.s}>
          <octahedronGeometry args={[1, 0]} />
          <meshBasicMaterial color={it.gold ? PAL[theme].cr1 : PAL[theme].cr2} wireframe transparent opacity={PAL[theme].crO} />
        </mesh>
      ))}
    </group>
  );
}

export default function CosmicScene() {
  const theme = useTheme();
  const pointer = useRef({ x: 0, y: 0 });
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const vis = () => setVisible(!document.hidden);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", vis);
    return () => { window.removeEventListener("pointermove", move); document.removeEventListener("visibilitychange", vis); };
  }, []);
  return (
    <Canvas
      dpr={[1, 1.25]}
      frameloop={visible ? "always" : "never"}
      camera={{ position: [0, 0, 8], fov: 60 }}
      gl={{ antialias: false, alpha: true, powerPreference: "low-power" }}
      style={{ background: "transparent" }}
    >
      <Aurora theme={theme} />
      <Stars pointer={pointer} theme={theme} />
      <Crystals pointer={pointer} theme={theme} />
    </Canvas>
  );
}
