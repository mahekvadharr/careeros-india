import { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import Avatar3D from "./Avatar3D";
import type { AvatarConfig } from "@/lib/avatar";

function Grab({ onShot }: { onShot: (url: string) => void }) {
  const { gl } = useThree();
  const frames = useRef(0);
  const done = useRef(false);
  useFrame(() => {
    frames.current += 1;
    if (!done.current && frames.current === 8) {
      done.current = true;
      try { onShot(gl.domElement.toDataURL("image/png")); } catch { /* ignore */ }
    }
  });
  return null;
}

// Renders the avatar once, off-screen, on a transparent background, and reports a PNG data URL.
export default function AvatarSnapshot({ avatar, onShot }: { avatar: AvatarConfig; onShot: (url: string) => void }) {
  useEffect(() => { /* mount only */ }, []);
  return (
    <div aria-hidden style={{ position: "fixed", left: -9999, top: 0, width: 560, height: 720, pointerEvents: "none", opacity: 0 }}>
      <Canvas dpr={1} camera={{ position: [0, 1.35, 4.9], fov: 34 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }} onCreated={({ camera }) => camera.lookAt(0, 1.05, 0)}>
        <ambientLight intensity={1.6} />
        <directionalLight position={[3, 5, 4]} intensity={2.4} />
        <pointLight position={[-3, 2, 2]} intensity={10} color={avatar.aura} distance={10} />
        <Suspense fallback={null}><Avatar3D config={avatar} glow={false} /></Suspense>
        <Grab onShot={onShot} />
      </Canvas>
    </div>
  );
}
