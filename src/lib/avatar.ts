export type AvatarConfig = {
  body: "boy" | "girl";
  skin: string;
  hairStyle: "short" | "buzz" | "spiky" | "long" | "bun" | "ponytail" | "curly" | "bald";
  hairColor: string;
  outfit: "tee" | "hoodie" | "jacket" | "robe" | "armor";
  outfitColor: string;
  pantsColor: string;
  hat: "none" | "cap" | "beanie" | "crown";
  glasses: "on" | "off";
  facial: "none" | "beard" | "stache";
  accessory: "none" | "headphones" | "cape" | "backpack" | "staff";
  aura: string;
};

export const SKIN_TONES = ["#f6d6bd", "#e9b997", "#d39a73", "#b07a52", "#8a5a3b", "#5e3b26"];
export const HAIR_COLORS = ["#1a1410", "#4a2e1a", "#8a5a2b", "#d4a84a", "#c0392b", "#6c5ce7", "#3aa0ff", "#e8e8f0"];
export const OUTFIT_COLORS = ["#5b6b4f", "#3a5bd9", "#1fa38a", "#c0392b", "#7d4cdb", "#2b3150", "#e6e6ef", "#e07b39", "#E3B65B"];
export const PANTS_COLORS = ["#6b7a4a", "#20263f", "#3b2f2f", "#444b6a", "#d9c9a8"];
export const AURAS = ["#E3B65B", "#3aa0ff", "#5fd4b0", "#ff7a9c", "#b388ff"];

export const HAIR_STYLES: AvatarConfig["hairStyle"][] = ["short", "buzz", "spiky", "long", "bun", "ponytail", "curly", "bald"];
export const OUTFITS: AvatarConfig["outfit"][] = ["tee", "hoodie", "jacket", "robe", "armor"];
export const HATS: AvatarConfig["hat"][] = ["none", "cap", "beanie", "crown"];
export const GLASSES: AvatarConfig["glasses"][] = ["off", "on"];
export const FACIALS: AvatarConfig["facial"][] = ["none", "beard", "stache"];
export const ACCESSORIES: AvatarConfig["accessory"][] = ["none", "headphones", "cape", "backpack", "staff"];

export const DEFAULT_AVATAR: AvatarConfig = {
  body: "boy",
  skin: SKIN_TONES[1],
  hairStyle: "short",
  hairColor: HAIR_COLORS[1],
  outfit: "tee",
  outfitColor: OUTFIT_COLORS[0],
  pantsColor: PANTS_COLORS[0],
  hat: "cap",
  glasses: "on",
  facial: "beard",
  accessory: "none",
  aura: AURAS[0],
};

// Accepts older saved avatars and fills in anything missing.
export function normalizeAvatar(a: Record<string, unknown> | null | undefined): AvatarConfig {
  const old = (a ?? {}) as Record<string, string>;
  const merged: Record<string, string> = { ...(DEFAULT_AVATAR as unknown as Record<string, string>), ...old };
  if (old.accessory === "glasses") { merged.glasses = "on"; merged.accessory = "none"; }
  if (old.accessory === "crown") { merged.hat = "crown"; merged.accessory = "none"; }
  if (a && !("hat" in old)) merged.hat = merged.hat === "cap" && !a ? "cap" : "none";
  if (a && !("facial" in old)) merged.facial = "none";
  if (a && !("glasses" in old) && old.accessory !== "glasses") merged.glasses = "off";
  if (!OUTFITS.includes(merged.outfit as never)) merged.outfit = "tee";
  if (!HAIR_STYLES.includes(merged.hairStyle as never)) merged.hairStyle = "short";
  if (!ACCESSORIES.includes(merged.accessory as never)) merged.accessory = "none";
  return merged as unknown as AvatarConfig;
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
    hat: pick(HATS),
    glasses: Math.random() > 0.6 ? "on" : "off",
    facial: body === "boy" ? pick(FACIALS) : "none",
    accessory: pick(ACCESSORIES),
    aura: pick(AURAS),
  };
}
