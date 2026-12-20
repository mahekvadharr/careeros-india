import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SCENE, useTheme, type ThemeId } from "@/lib/theme";

const PAL: Record<ThemeId, { a: string; b: string; spark: string }> = {
  night: { a: "#050a22", b: "#10206a", spark: "#6f8cff" },
  day: { a: "#1f9bd1", b: "#7fd9f2", spark: "#ffffff" },
  dusk: { a: "#220a52", b: "#7b2fa0", spark: "#ff9fd8" },
};

export default function Sea() {
  const theme = useTheme();
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() },
    uS: { value: new THREE.Color() }, uFog: { value: new THREE.Color() },
  }), []);
  useFrame((s) => {
    if (!mat.current) return;
    const u = mat.current.uniforms; const p = PAL[theme];
    u.uTime.value = s.clock.elapsedTime;
    u.uA.value.set(p.a); u.uB.value.set(p.b); u.uS.value.set(p.spark); u.uFog.value.set(SCENE[theme].fog);
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -7, -70]}>
      <planeGeometry args={[700, 700, 1, 1]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={`varying vec2 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xz; vec4 mv = viewMatrix * w; vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`}
        fragmentShader={`
          varying vec2 vW; varying float vD;
          uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec3 uS; uniform vec3 uFog;
          void main(){
            vec2 p = vW * 0.18;
            float w = sin(p.x*1.7 + uTime*0.7) * cos(p.y*1.3 - uTime*0.5) + sin((p.x+p.y)*2.3 + uTime*0.9)*0.5;
            vec3 col = mix(uA, uB, smoothstep(-1.2, 1.4, w));
            float g = sin(vW.x*1.9 + uTime*1.6) * sin(vW.y*1.7 - uTime*1.2);
            col += uS * pow(max(g, 0.0), 14.0) * 0.55;
            float f = smoothstep(55.0, 190.0, vD);
            gl_FragColor = vec4(mix(col, uFog, f), 1.0);
          }
        `}
      />
    </mesh>
  );
}
