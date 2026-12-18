import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import SceneSky from "./SceneSky";
import { SCENE, useTheme } from "@/lib/theme";
import Avatar3D from "./Avatar3D";
import {
  type AvatarConfig, SKIN_TONES, HAIR_COLORS, OUTFIT_COLORS, PANTS_COLORS, AURAS,
  HAIR_STYLES, OUTFITS, ACCESSORIES, HATS, GLASSES, FACIALS, randomAvatar,
} from "@/lib/avatar";
import { Button } from "@/components/ui/button";
import { Shuffle } from "lucide-react";

function Swatches({ label, colors, value, onChange }: { label: string; colors: string[]; value: string; onChange: (c: string) => void }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{label}</div>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`${label} ${c}`}
            onClick={() => onChange(c)}
            className={`h-8 w-8 rounded-full border-2 transition ${value === c ? "border-white scale-110" : "border-transparent opacity-80 hover:opacity-100"}`}
            style={{ background: c }}
          />
        ))}
      </div>
    </div>
  );
}

function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{label}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onChange(o)}
            className={`px-3 py-1.5 rounded-full text-sm capitalize border transition ${value === o ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground hover:border-primary/40"}`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function AvatarCreator({ value, onChange }: { value: AvatarConfig; onChange: (a: AvatarConfig) => void }) {
  const T = SCENE[useTheme()];
  const set = <K extends keyof AvatarConfig>(k: K, v: AvatarConfig[K]) => onChange({ ...value, [k]: v });
  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <div className="card overflow-hidden h-[380px] lg:h-[520px] relative">
        <Canvas dpr={[1, 1.75]} camera={{ position: [0, 1.7, 5], fov: 38 }} gl={{ antialias: true }}>
          <SceneSky stars={400} />
          <pointLight position={[-3, 2, 2]} intensity={14} color={value.aura} distance={10} />
          <Suspense fallback={null}>
            <group position={[0, -0.55, 0]}>
              {/* soft rounded set pieces, like a 3D illustration */}
              <mesh position={[-1.5, 0.35, -1.2]}><sphereGeometry args={[0.7, 24, 16]} /><meshStandardMaterial color="#a8d46a" roughness={0.6} /></mesh>
              <mesh position={[1.6, 0.25, -1.4]}><sphereGeometry args={[0.55, 24, 16]} /><meshStandardMaterial color="#8fc2ff" roughness={0.6} /></mesh>
              <mesh position={[0, 0.2, -3.4]}><torusGeometry args={[2.0, 0.2, 16, 48, Math.PI]} /><meshStandardMaterial color="#e9d9bd" roughness={0.6} /></mesh>
              <mesh position={[0, -0.06, 0]}><cylinderGeometry args={[1.05, 1.15, 0.22, 40]} /><meshStandardMaterial color={T.pedestal} roughness={0.7} /></mesh>
              <Avatar3D config={value} />
            </group>
          </Suspense>
          <OrbitControls enablePan={false} minDistance={3} maxDistance={7} target={[0, 1.0, 0]} autoRotate autoRotateSpeed={1.4} maxPolarAngle={Math.PI / 2} />
        </Canvas>
        <p className="absolute bottom-2 left-3 text-[11px] text-muted-foreground pointer-events-none">Drag to rotate · scroll to zoom</p>
      </div>

      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Chips label="Body" options={["boy", "girl"] as const} value={value.body} onChange={(v) => set("body", v)} />
          <Button type="button" variant="outline" size="sm" onClick={() => onChange(randomAvatar())}>
            <Shuffle className="h-4 w-4 mr-1" />Surprise me
          </Button>
        </div>
        <Swatches label="Skin" colors={SKIN_TONES} value={value.skin} onChange={(c) => set("skin", c)} />
        <Chips label="Hair" options={HAIR_STYLES} value={value.hairStyle} onChange={(v) => set("hairStyle", v)} />
        <Swatches label="Hair colour" colors={HAIR_COLORS} value={value.hairColor} onChange={(c) => set("hairColor", c)} />
        <Chips label="Outfit" options={OUTFITS} value={value.outfit} onChange={(v) => set("outfit", v)} />
        <Swatches label="Outfit colour" colors={OUTFIT_COLORS} value={value.outfitColor} onChange={(c) => set("outfitColor", c)} />
        <Swatches label="Pants" colors={PANTS_COLORS} value={value.pantsColor} onChange={(c) => set("pantsColor", c)} />
        <Chips label="Hat" options={HATS} value={value.hat} onChange={(v) => set("hat", v)} />
        <Chips label="Glasses" options={GLASSES} value={value.glasses} onChange={(v) => set("glasses", v)} />
        <Chips label="Facial hair" options={FACIALS} value={value.facial} onChange={(v) => set("facial", v)} />
        <Chips label="Extra" options={ACCESSORIES} value={value.accessory} onChange={(v) => set("accessory", v)} />
        <Swatches label="Aura" colors={AURAS} value={value.aura} onChange={(c) => set("aura", c)} />
      </div>
    </div>
  );
}
