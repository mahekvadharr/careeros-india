import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AvatarConfig } from "@/lib/avatar";

// Glossy, rounded "3D illustration" look.
function G({ color, emissive, ei = 0, rough = 0.42 }: { color: string; emissive?: string; ei?: number; rough?: number }) {
  return <meshPhysicalMaterial color={color} roughness={rough} clearcoat={0.55} clearcoatRoughness={0.35} emissive={emissive ?? "#000000"} emissiveIntensity={ei} />;
}

const HEAD_Y = 1.78;
const HEAD_R = 0.52;

function Hair({ style, color, girl, hatOn }: { style: AvatarConfig["hairStyle"]; color: string; girl: boolean; hatOn: boolean }) {
  if (style === "bald") return null;
  // with a hat on, only the hair that hangs out (long / ponytail) shows
  const hangs = style === "long" || style === "ponytail";
  void hangs;
  const cap = style === "buzz" ? 0.46 : style === "long" || girl ? 0.6 : 0.52;
  return (
    <group>
      {!hatOn && <mesh position={[0, 0.03, -0.02]} rotation={[-0.15, 0, 0]}>
        <sphereGeometry args={[HEAD_R + (style === "buzz" ? 0.01 : 0.04), 24, 18, 0, Math.PI * 2, 0, Math.PI * cap]} />
        <G color={color} rough={0.6} />
      </mesh>}
      {style === "short" && !hatOn && (
        <mesh position={[0, 0.34, 0.34]} rotation={[0.5, 0, 0]}>
          <sphereGeometry args={[0.3, 14, 10]} />
          <G color={color} rough={0.6} />
        </mesh>
      )}
      {style === "spiky" && !hatOn && [-0.3, -0.1, 0.1, 0.3].map((x, i) => (
        <mesh key={i} position={[x, 0.55, 0.05]} rotation={[0, 0, -x * 1.4]}>
          <coneGeometry args={[0.13, 0.42, 6]} />
          <G color={color} rough={0.6} />
        </mesh>
      ))}
      {style === "long" && (
        <mesh position={[0, -0.32, -0.28]}>
          <capsuleGeometry args={[0.4, 0.55, 6, 14]} />
          <G color={color} rough={0.6} />
        </mesh>
      )}
      {style === "bun" && !hatOn && (
        <mesh position={[0, 0.62, -0.08]}><sphereGeometry args={[0.22, 14, 12]} /><G color={color} rough={0.6} /></mesh>
      )}
      {style === "ponytail" && (
        <mesh position={[0, -0.05, -0.58]} rotation={[0.7, 0, 0]}>
          <capsuleGeometry args={[0.13, 0.6, 6, 12]} />
          <G color={color} rough={0.6} />
        </mesh>
      )}
      {style === "curly" && !hatOn && [[-0.34, 0.38], [0, 0.55], [0.34, 0.38], [-0.46, 0.08], [0.46, 0.08], [-0.2, 0.52], [0.2, 0.52]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0]}><sphereGeometry args={[0.2, 10, 10]} /><G color={color} rough={0.65} /></mesh>
      ))}
    </group>
  );
}

function Hat({ hat, color, aura }: { hat: AvatarConfig["hat"]; color: string; aura: string }) {
  if (hat === "none") return null;
  if (hat === "crown")
    return <mesh position={[0, 0.58, 0]}><coneGeometry args={[0.3, 0.3, 5]} /><G color="#f5c542" emissive="#f5c542" ei={0.5} /></mesh>;
  if (hat === "beanie")
    return (
      <group position={[0, 0.06, 0]}>
        <mesh><sphereGeometry args={[HEAD_R + 0.07, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.55]} /><G color={color} rough={0.8} /></mesh>
        <mesh position={[0, 0.54, 0]}><sphereGeometry args={[0.1, 10, 10]} /><G color={aura} /></mesh>
      </group>
    );
  // baseball cap, like the reference character
  return (
    <group position={[0, 0.05, 0]}>
      <mesh rotation={[-0.1, 0, 0]}><sphereGeometry args={[HEAD_R + 0.06, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.52]} /><G color={color} /></mesh>
      <mesh position={[0, 0.14, 0.5]} rotation={[0.15, 0, 0]}><boxGeometry args={[0.62, 0.05, 0.5]} /><G color={color} /></mesh>
    </group>
  );
}

export default function Avatar3D({ config, walking = false, walkRef, lookRef, glow = true }: { config: AvatarConfig; walking?: boolean; walkRef?: { current: boolean }; lookRef?: { current: { x: number; y: number } }; glow?: boolean }) {
  const girl = config.body === "girl";
  const root = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const aura = useRef<THREE.Mesh>(null);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const w = walkRef ? walkRef.current : walking;
    const sp = w ? 9 : 1.6;
    const amp = w ? 0.7 : 0.05;
    if (armL.current) armL.current.rotation.x = Math.sin(t * sp) * amp;
    if (armR.current) armR.current.rotation.x = -Math.sin(t * sp) * amp;
    if (legL.current) legL.current.rotation.x = -Math.sin(t * sp) * (w ? 0.7 : 0);
    if (legR.current) legR.current.rotation.x = Math.sin(t * sp) * (w ? 0.7 : 0);
    if (root.current) root.current.position.y = Math.abs(Math.sin(t * sp)) * (w ? 0.09 : 0.02);
    if (head.current) {
      head.current.rotation.z = Math.sin(t * 1.3) * 0.04;
      if (lookRef) {
        head.current.rotation.y = THREE.MathUtils.lerp(head.current.rotation.y, THREE.MathUtils.clamp(lookRef.current.x, -1, 1) * 0.6, 0.08);
        head.current.rotation.x = THREE.MathUtils.lerp(head.current.rotation.x, THREE.MathUtils.clamp(lookRef.current.y, -1, 1) * 0.3, 0.08);
      }
    }
    if (aura.current) {
      aura.current.rotation.z = t * 0.8;
      (aura.current.material as THREE.MeshBasicMaterial).opacity = 0.4 + Math.sin(t * 2) * 0.12;
    }
  });

  const torsoW = girl ? 0.27 : 0.31;
  const dress = girl && (config.outfit === "robe" || config.outfit === "tee" || config.outfit === "hoodie");

  return (
    <group ref={root}>
      {glow && (
        <mesh ref={aura} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.62, 0.78, 40]} />
          <meshBasicMaterial color={config.aura} transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* legs + sneakers */}
      {[-0.15, 0.15].map((x, i) => (
        <group key={x} ref={i === 0 ? legL : legR} position={[x, 0.62, 0]}>
          <mesh position={[0, -0.3, 0]}><capsuleGeometry args={[0.13, 0.3, 6, 12]} /><G color={config.pantsColor} rough={0.7} /></mesh>
          <mesh position={[0, -0.56, 0.06]}><capsuleGeometry args={[0.12, 0.14, 6, 10]} /><G color="#f1efe8" /></mesh>
          <mesh position={[0, -0.6, 0.06]} scale={[1, 0.5, 1.5]}><sphereGeometry args={[0.15, 12, 10]} /><G color="#1b1b24" /></mesh>
        </group>
      ))}

      {/* torso (small, rounded) */}
      <mesh position={[0, 0.98, 0]} scale={[1, 1, 0.85]}>
        <capsuleGeometry args={[torsoW, 0.32, 8, 16]} />
        <G color={config.outfitColor} rough={0.55} />
      </mesh>
      {dress && (
        <mesh position={[0, 0.7, 0]}><coneGeometry args={[0.46, 0.5, 14]} /><G color={config.outfitColor} rough={0.55} /></mesh>
      )}
      {config.outfit === "robe" && !girl && (
        <mesh position={[0, 0.66, 0]}><cylinderGeometry args={[0.3, 0.46, 0.56, 14]} /><G color={config.outfitColor} rough={0.55} /></mesh>
      )}
      {config.outfit === "hoodie" && (
        <mesh position={[0, 1.3, -0.13]}><torusGeometry args={[0.2, 0.09, 10, 18]} /><G color={config.outfitColor} rough={0.7} /></mesh>
      )}
      {config.outfit === "jacket" && (
        <mesh position={[0, 0.98, 0.24]}><boxGeometry args={[0.07, 0.62, 0.03]} /><G color="#f1efe8" /></mesh>
      )}
      {config.outfit === "armor" && (
        <>
          {[-1, 1].map((x) => <mesh key={x} position={[x * 0.34, 1.24, 0]}><sphereGeometry args={[0.15, 12, 10]} /><G color="#b9c0d8" rough={0.25} /></mesh>)}
          <mesh position={[0, 1.0, 0.22]}><boxGeometry args={[0.34, 0.36, 0.05]} /><G color="#b9c0d8" emissive={config.aura} ei={0.3} rough={0.25} /></mesh>
        </>
      )}

      {/* arms */}
      {[-1, 1].map((sx) => (
        <group key={sx} ref={sx === -1 ? armL : armR} position={[sx * (torsoW + 0.14), 1.2, 0]}>
          <mesh position={[0, -0.22, 0]}><capsuleGeometry args={[0.095, 0.3, 6, 10]} /><G color={config.outfitColor} rough={0.55} /></mesh>
          <mesh position={[0, -0.52, 0]}><sphereGeometry args={[0.1, 12, 10]} /><G color={config.skin} rough={0.5} /></mesh>
          {config.accessory === "staff" && sx === 1 && (
            <group position={[0, -0.52, 0.1]}>
              <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.03, 0.035, 1.7, 8]} /><G color="#6b4a2b" /></mesh>
              <mesh position={[0, 1.15, 0]}><octahedronGeometry args={[0.15]} /><G color={config.aura} emissive={config.aura} ei={1} /></mesh>
            </group>
          )}
        </group>
      ))}

      {/* big round head */}
      <group ref={head} position={[0, HEAD_Y, 0]}>
        <mesh><sphereGeometry args={[HEAD_R, 32, 24]} /><G color={config.skin} rough={0.5} /></mesh>
        {[-1, 1].map((x) => <mesh key={x} position={[x * 0.5, -0.02, 0]}><sphereGeometry args={[0.1, 12, 10]} /><G color={config.skin} rough={0.5} /></mesh>)}
        <mesh position={[0, -0.04, 0.5]}><sphereGeometry args={[0.07, 12, 10]} /><G color={config.skin} rough={0.5} /></mesh>
        {[-1, 1].map((x) => (
          <group key={x}>
            <mesh position={[x * 0.17, 0.05, 0.46]}><sphereGeometry args={[0.06, 12, 10]} /><meshBasicMaterial color="#17141c" /></mesh>
            <mesh position={[x * 0.17, 0.15, 0.47]} rotation={[0, 0, x * -0.15]}><boxGeometry args={[0.12, 0.018, 0.02]} /><meshBasicMaterial color={config.hairColor} /></mesh>
          </group>
        ))}
        <mesh position={[0, -0.17, 0.47]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.07, 0.014, 8, 14, Math.PI]} /><meshBasicMaterial color="#6e2f35" /></mesh>
        {girl && [-1, 1].map((x) => <mesh key={x} position={[x * 0.3, -0.1, 0.4]}><sphereGeometry args={[0.055, 10, 8]} /><meshBasicMaterial color="#f08ca0" transparent opacity={0.45} /></mesh>)}
        {config.facial === "beard" && (
          <mesh position={[0, -0.02, 0]}><sphereGeometry args={[HEAD_R + 0.025, 24, 16, 0, Math.PI * 2, Math.PI * 0.645, Math.PI * 0.355]} /><G color={config.hairColor} rough={0.7} /></mesh>
        )}
        {config.facial === "stache" && (
          <mesh position={[0, -0.1, 0.5]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.035, 0.18, 4, 8]} /><G color={config.hairColor} rough={0.7} /></mesh>
        )}
        <Hair style={config.hairStyle} color={config.hairColor} girl={girl} hatOn={config.hat === "cap" || config.hat === "beanie"} />
        <Hat hat={config.hat} color={config.outfitColor} aura={config.aura} />
        {config.glasses === "on" && (
          <group position={[0, 0.05, 0.47]}>
            {[-1, 1].map((x) => <mesh key={x} position={[x * 0.17, 0, 0]}><torusGeometry args={[0.1, 0.017, 8, 20]} /><meshBasicMaterial color="#14141c" /></mesh>)}
            <mesh><boxGeometry args={[0.08, 0.015, 0.015]} /><meshBasicMaterial color="#14141c" /></mesh>
          </group>
        )}
        {config.accessory === "headphones" && (
          <group>
            <mesh position={[0, 0.06, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.55, 0.035, 8, 28, Math.PI]} /><G color="#20233a" /></mesh>
            {[-1, 1].map((x) => <mesh key={x} position={[x * 0.55, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.15, 0.15, 0.1, 16]} /><G color={config.aura} emissive={config.aura} ei={0.35} /></mesh>)}
          </group>
        )}
      </group>

      {config.accessory === "cape" && (
        <mesh position={[0, 0.95, -0.27]} rotation={[0.1, 0, 0]}>
          <boxGeometry args={[0.72, 1.1, 0.05]} /><G color={config.aura} emissive={config.aura} ei={0.2} />
        </mesh>
      )}
      {config.accessory === "backpack" && (
        <mesh position={[0, 1.0, -0.3]}><capsuleGeometry args={[0.18, 0.25, 6, 10]} /><G color="#7a5a3a" /></mesh>
      )}
    </group>
  );
}
