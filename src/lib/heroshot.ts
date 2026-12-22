// Holds a transparent PNG snapshot of the player's real 3D avatar, used on the shareable hero card.
let key = "";
let img: HTMLImageElement | null = null;

export const heroShotKey = (avatar: unknown) => JSON.stringify(avatar);
export const hasHeroShot = (k: string) => key === k && !!img;
export const getHeroShot = () => img;
export function setHeroShot(k: string, dataUrl: string) {
  const i = new Image();
  i.onload = () => { img = i; key = k; };
  i.src = dataUrl;
}
