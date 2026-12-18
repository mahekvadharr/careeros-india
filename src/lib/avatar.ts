export type AvatarConfig = {
  body: "boy" | "girl";
  skin: string;
  hairStyle: "short" | "spiky" | "long" | "bun" | "ponytail" | "curly" | "bald";
  hairColor: string;
  outfit: "hoodie" | "jacket" | "robe" | "armor";
  outfitColor: string;
  pantsColor: string;
  accessory: "none" | "glasses" | "cape" | "backpack" | "staff" | "crown";
  aura: string;
};

export const SKIN_TONES = ["#f5d5b8", "#e8b894", "#d39a73", "#b07a52", "#8a5a3b", "#5e3b26"];
export const HAIR_COLORS = ["#1a1410", "#4a2e1a", "#8a5a2b", "#d4a84a", "#c0392b", "#6c5ce7", "#3aa0ff", "#e8e8f0"];
export const OUTFIT_COLORS = ["#c6a15b", "#3a5bd9", "#1fa38a", "#c0392b", "#7d4cdb", "#2b3150", "#e6e6ef", "#e07b39"];
export const PANTS_COLORS = ["#20263f", "#3b2f2f", "#2a4a3a", "#444b6a", "#1a1a1a"];
export const AURAS = ["#c6a15b", "#3aa0ff", "#5fd4b0", "#ff7a7a", "#b388ff"];

export const HAIR_STYLES: AvatarConfig["hairStyle"][] = ["short", "spiky", "long", "bun", "ponytail", "curly", "bald"];
export const OUTFITS: AvatarConfig["outfit"][] = ["hoodie", "jacket", "robe", "armor"];
export const ACCESSORIES: AvatarConfig["accessory"][] = ["none", "glasses", "cape", "backpack", "staff", "crown"];

export const DEFAULT_AVATAR: AvatarConfig = {
  body: "boy",
  skin: SKIN_TONES[1],
  hairStyle: "short",
  hairColor: HAIR_COLORS[1],
  outfit: "hoodie",
  outfitColor: OUTFIT_COLORS[0],
  pantsColor: PANTS_COLORS[0],
  accessory: "none",
  aura: AURAS[0],
};

export function normalizeAvatar(a: Partial<AvatarConfig> | null | undefined): AvatarConfig {
  return { ...DEFAULT_AVATAR, ...(a ?? {}) };
}

function pick<T>(arr: readonly T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomAvatar(): AvatarConfig {
  const body = Math.random() > 0.5 ? "girl" : "boy";
  return {
    body,
    skin: pick(SKIN_TONES),
    hairStyle: pick(HAIR_STYLES),
    hairColor: pick(HAIR_COLORS),
    outfit: pick(OUTFITS),
    outfitColor: pick(OUTFIT_COLORS),
    pantsColor: pick(PANTS_COLORS),
    accessory: pick(ACCESSORIES),
    aura: pick(AURAS),
  };
}
