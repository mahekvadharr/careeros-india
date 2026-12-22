// Draws a shareable 1080x1350 hero card to a canvas and returns a PNG blob.
import { getHeroShot } from "./heroshot";

export type HeroCardData = { name: string; title: string; level: number; xp: number; pct: number; realm: string; realmColor: string; dream: string; done: number; total: number; streak: number; archetype: string };

export async function renderHeroCard(d: HeroCardData): Promise<Blob> {
  const W = 1080, H = 1350;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0b1030"); bg.addColorStop(0.55, "#241a5c"); bg.addColorStop(1, "#5b2a6e");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // stars
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.6})`; g.fillRect(rnd() * W, rnd() * H * 0.7, 2 + rnd() * 2, 2 + rnd() * 2); }
  // island
  g.fillStyle = d.realmColor; g.globalAlpha = 0.9;
  g.beginPath(); g.ellipse(W / 2, 1000, 300, 70, 0, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 1; g.fillStyle = "rgba(0,0,0,.35)";
  g.beginPath(); g.moveTo(W / 2 - 270, 1010); g.lineTo(W / 2 + 270, 1010); g.lineTo(W / 2, 1120); g.closePath(); g.fill();
  const shot = getHeroShot();
  if (shot) {
    const h = 640, w = (shot.width / shot.height) * h;
    g.drawImage(shot, W / 2 - w / 2, 395, w, h);
  } else {
    g.fillStyle = "#f1c9a5"; g.beginPath(); g.arc(W / 2, 640, 120, 0, 7); g.fill();
    g.fillStyle = "#3b4a2e"; g.beginPath(); g.arc(W / 2, 600, 124, Math.PI, 0); g.fill();
    g.fillStyle = "#222"; g.beginPath(); g.arc(W / 2 - 40, 650, 12, 0, 7); g.arc(W / 2 + 40, 650, 12, 0, 7); g.fill();
    g.fillStyle = "#3b4a2e"; g.fillRect(W / 2 - 90, 760, 180, 130);
  }
  g.textAlign = "center";
  g.fillStyle = "#E3B65B"; g.font = "600 34px Inter, sans-serif"; g.fillText("CAREEROS INDIA  ·  AURANIA", W / 2, 110);
  g.fillStyle = "#fff"; g.font = "700 96px Georgia, serif"; g.fillText(d.name.slice(0, 16), W / 2, 250);
  g.fillStyle = "#d9d4ff"; g.font = "500 44px Inter, sans-serif"; g.fillText(`Lv ${d.level} · ${d.title}`, W / 2, 320);
  // xp bar
  g.fillStyle = "rgba(255,255,255,.15)"; g.fillRect(240, 360, 600, 18);
  g.fillStyle = "#E3B65B"; g.fillRect(240, 360, 6 * Math.max(2, d.pct), 18);
  g.fillStyle = "#fff"; g.font = "600 48px Inter, sans-serif"; g.fillText(d.realm, W / 2, 1185);
  g.fillStyle = "#bfb8ff"; g.font = "400 36px Inter, sans-serif";
  g.fillText(`${d.done}/${d.total} checkpoints  ·  ${d.streak}-day streak`, W / 2, 1240);
  if (d.dream) { g.fillStyle = "#E3B65B"; g.font = "italic 38px Georgia, serif"; g.fillText(`Heading to ${d.dream}`.slice(0, 44), W / 2, 1300); }
  return await new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
}

export async function shareHeroCard(d: HeroCardData) {
  const blob = await renderHeroCard(d);
  const file = new File([blob], "my-aurania-hero.png", { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (x: unknown) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], text: "My journey on CareerOS India" } as ShareData); return; } catch { /* fall through to download */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "my-aurania-hero.png"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
