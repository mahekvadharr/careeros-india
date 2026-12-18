import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AvatarConfig } from "@/lib/avatar";

function Mat({ color, emissive, ei = 0 }: { color: string; emissive?: string; ei?: number }) {
  return <meshStandardMaterial color={color} flatShading roughness={0.7} emissive={emissive ?? "#000"} emissiveIntensity={ei} />;
}

function Hair({ style, color, girl }: { style: AvatarConfig["hairStyle"]; color: string; girl: boolean }) {
  if (style === "bald") return null;
  return (
    <group>
      {/* cap over the top of the head */}
      <mesh position={[0, 0.07, -0.02]}>
        <sphereGeometry args={[0.37, 14, 12, 0, Math.PI * 2, 0, Math.PI * (style === "long" || girl ? 0.58 : 0.5)]} />
        <Mat color={color} />
      </mesh>
      {style === "spiky" &&
        [-0.2, -0.07, 0.07, 0.2].map((x, i) => (
          <mesh key={i} position={[x, 0.42, 0]} rotation={[0, 0, -x * 1.5]}>
            <coneGeometry args={[0.09, 0.3, 5]} />
            <Mat color={color} />
          </mesh>
        ))}
      {style === "long" && (
        <mesh position={[0, -0.28, -0.14]}>
          <boxGeometry args={[0.7, 0.8, 0.22]} />
          <Mat color={color} />
        </mesh>
      )}
      {style === "bun" && (
        <mesh position={[0, 0.5, -0.05]}>
          <sphereGeometry args={[0.16, 10, 10]} />
          <Mat color={color} />
        </mesh>
      )}
      {style === "ponytail" && (
        <mesh position={[0, -0.12, -0.38]} rotation={[0.6, 0, 0]}>
          <capsuleGeometry args={[0.1, 0.5, 4, 8]} />
          <Mat color={color} />
        </mesh>
      )}
      {style === "curly" &&
        [[-0.25, 0.28], [0, 0.4], [0.25, 0.28], [-0.32, 0.05], [0.32, 0.05]].map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0]}>
            <sphereGeometry args={[0.16, 8, 8]} />
            <Mat color={color} />
          </mesh>
        ))}
    </group>
  );
}

export default function Avatar3D({ config, walking = false, walkRef, glow = true }: { config: AvatarConfig; walking?: boolean; walkRef?: { current: boolean }; glow?: boolean }) {
  const girl = config.body === "girl";
  const root = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const aura = useRef<THREE.Mesh>(null);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const walking_ = walkRef ? walkRef.current : walking;
    const sp = walking_ ? 9 : 1.6;
    const amp = walking_ ? 0.7 : 0.06;
    if (armL.current) armL.current.rotation.x = Math.sin(t * sp) * amp;
    if (armR.current) armR.current.rotation.x = -Math.sin(t * sp) * amp;
    if (legL.current) legL.current.rotation.x = -Math.sin(t * sp) * (walking_ ? 0.7 : 0);
    if (legR.current) legR.current.rotation.x = Math.sin(t * sp) * (walking_ ? 0.7 : 0);
    if (root.current) root.current.position.y = Math.abs(Math.sin(t * sp)) * (walking_ ? 0.08 : 0.02);
    if (aura.current) {
      aura.current.rotation.y = t * 0.8;
      (aura.current.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(t * 2) * 0.1;
    }
  });

  const shoulder = girl ? 0.3 : 0.36;
  const torsoW = girl ? 0.5 : 0.62;
  const dress = girl && (config.outfit === "robe" || config.outfit === "hoodie");

  return (
    <group ref={root}>
      {glow && (
        <mesh ref={aura} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.55, 0.7, 32]} />
          <meshBasicMaterial color={config.aura} transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* legs */}
      <group ref={legL} position={[-0.14, 0.62, 0]}>
        <mesh position={[0, -0.3, 0]}><boxGeometry args={[0.2, 0.62, 0.22]} /><Mat color={config.pantsColor} /></mesh>
        <mesh position={[0, -0.6, 0.04]}><boxGeometry args={[0.22, 0.12, 0.3]} /><Mat color="#15151f" /></mesh>
      </group>
      <group ref={legR} position={[0.14, 0.62, 0]}>
        <mesh position={[0, -0.3, 0]}><boxGeometry args={[0.2, 0.62, 0.22]} /><Mat color={config.pantsColor} /></mesh>
        <mesh position={[0, -0.6, 0.04]}><boxGeometry args={[0.22, 0.12, 0.3]} /><Mat color="#15151f" /></mesh>
      </group>

      {/* torso */}
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[torsoW, 0.7, 0.34]} />
        <Mat color={config.outfitColor} />
      </mesh>
      {dress && (
        <mesh position={[0, 0.72, 0]}>
          <coneGeometry args={[0.46, 0.55, 8]} />
          <Mat color={config.outfitColor} />
        </mesh>
      )}
      {config.outfit === "robe" && !girl && (
        <mesh position={[0, 0.65, 0]}>
          <cylinderGeometry args={[0.32, 0.46, 0.6, 8]} />
          <Mat color={config.outfitColor} />
        </mesh>
      )}
      {config.outfit === "hoodie" && (
        <mesh position={[0, 1.33, -0.12]}><sphereGeometry args={[0.24, 10, 8]} /><Mat color={config.outfitColor} /></mesh>
      )}
      {config.outfit === "armor" && (
        <>
          <mesh position={[-shoulder - 0.04, 1.28, 0]}><sphereGeometry args={[0.17, 8, 8]} /><Mat color="#aab2c8" /></mesh>
          <mesh position={[shoulder + 0.04, 1.28, 0]}><sphereGeometry args={[0.17, 8, 8]} /><Mat color="#aab2c8" /></mesh>
          <mesh position={[0, 1.02, 0.18]}><boxGeometry args={[0.36, 0.4, 0.05]} /><Mat color="#aab2c8" emissive={config.aura} ei={0.25} /></mesh>
        </>
      )}
      {config.outfit === "jacket" && (
        <mesh position={[0, 1.0, 0.18]}><boxGeometry args={[0.1, 0.7, 0.03]} /><Mat color="#e8e8f0" /></mesh>
      )}

      {/* arms */}
      <group ref={armL} position={[-shoulder - 0.08, 1.3, 0]}>
        <mesh position={[0, -0.28, 0]}><boxGeometry args={[0.16, 0.6, 0.18]} /><Mat color={config.outfitColor} /></mesh>
        <mesh position={[0, -0.62, 0]}><sphereGeometry args={[0.09, 8, 8]} /><Mat color={config.skin} /></mesh>
      </group>
      <group ref={armR} position={[shoulder + 0.08, 1.3, 0]}>
        <mesh position={[0, -0.28, 0]}><boxGeometry args={[0.16, 0.6, 0.18]} /><Mat color={config.outfitColor} /></mesh>
        <mesh position={[0, -0.62, 0]}><sphereGeometry args={[0.09, 8, 8]} /><Mat color={config.skin} /></mesh>
        {config.accessory === "staff" && (
          <group position={[0, -0.62, 0.1]}>
            <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.025, 0.03, 1.5, 6]} /><Mat color="#6b4a2b" /></mesh>
            <mesh position={[0, 1.0, 0]}><octahedronGeometry args={[0.13]} /><Mat color={config.aura} emissive={config.aura} ei={1} /></mesh>
          </group>
        )}
      </group>

      {/* head */}
      <group position={[0, 1.72, 0]}>
        <mesh><sphereGeometry args={[0.34, 16, 14]} /><Mat color={config.skin} /></mesh>
        <mesh position={[-0.12, 0.02, 0.3]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#14141c" /></mesh>
        <mesh position={[0.12, 0.02, 0.3]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#14141c" /></mesh>
        <mesh position={[0, -0.12, 0.31]}><boxGeometry args={[0.1, 0.02, 0.02]} /><meshBasicMaterial color="#7a3b3b" /></mesh>
        {girl && (
          <>
            <mesh position={[-0.2, -0.06, 0.28]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#e89a9a" transparent opacity={0.5} /></mesh>
            <mesh position={[0.2, -0.06, 0.28]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#e89a9a" transparent opacity={0.5} /></mesh>
          </>
        )}
        <Hair style={config.hairStyle} color={config.hairColor} girl={girl} />
        {config.accessory === "glasses" && (
          <group position={[0, 0.02, 0.33]}>
            <mesh position={[-0.12, 0, 0]}><torusGeometry args={[0.07, 0.012, 6, 16]} /><meshBasicMaterial color="#111" /></mesh>
            <mesh position={[0.12, 0, 0]}><torusGeometry args={[0.07, 0.012, 6, 16]} /><meshBasicMaterial color="#111" /></mesh>
            <mesh><boxGeometry args={[0.08, 0.012, 0.012]} /><meshBasicMaterial color="#111" /></mesh>
          </group>
        )}
        {config.accessory === "crown" && (
          <mesh position={[0, 0.4, 0]}><coneGeometry args={[0.25, 0.22, 5]} /><Mat color="#f5c542" emissive="#f5c542" ei={0.5} /></mesh>
        )}
      </group>

      {config.accessory === "cape" && (
        <mesh position={[0, 0.95, -0.22]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[0.7, 1.2, 0.05]} />
          <Mat color={config.aura} emissive={config.aura} ei={0.2} />
        </mesh>
      )}
      {config.accessory === "backpack" && (
        <mesh position={[0, 1.0, -0.28]}>
          <boxGeometry args={[0.4, 0.5, 0.2]} />
          <Mat color="#5a4632" />
        </mesh>
      )}
    </group>
  );
}
