import * as THREE from "three";

export const HOME_R = 11;
export const PLAZA = new THREE.Vector3(0, 0, 4.4);
export const GATE_POINT = new THREE.Vector3(0, 0, -13);

export function realmPos(i: number) {
  return new THREE.Vector3(Math.sin(i * 1.05) * 8, 0, -27 - i * 11);
}
export function realmStand(i: number) {
  const p = realmPos(i);
  return new THREE.Vector3(p.x, 0, p.z + 2.5);
}

export type LandmarkKey =
  | "citadel" | "gate" | "oracle" | "starchart" | "quests" | "armory" | "lens" | "arena" | "hall" | "mailbox";

export type Landmark = {
  key: LandmarkKey;
  name: string;
  sub: string;
  route: string;
  x: number;
  z: number;
  color: string;
  blurb: string;
};

export const LANDMARKS: Landmark[] = [
  { key: "citadel", name: "The Citadel", sub: "Dashboard", route: "/dashboard", x: 0, z: -1.5, color: "#E3B65B", blurb: "Your command centre." },
  { key: "gate", name: "The Realms", sub: "Journey", route: "/journey", x: 0, z: -9, color: "#b388ff", blurb: "Step through. Level up." },
  { key: "oracle", name: "The Oracle", sub: "AI Mentor", route: "/mentor", x: -6.5, z: -4.5, color: "#7aa2ff", blurb: "Ask anything." },
  { key: "starchart", name: "Star Chart", sub: "Career GPS", route: "/roadmap", x: 6.5, z: -4.5, color: "#5fd4ff", blurb: "Your semester-by-semester map." },
  { key: "quests", name: "Daily Quests", sub: "Weekly Mission", route: "/weekly", x: -8, z: 1, color: "#ffd86b", blurb: "Small wins, big streaks." },
  { key: "armory", name: "The Armory", sub: "Resume Analyzer", route: "/resume", x: 8, z: 1, color: "#ff7a7a", blurb: "Sharpen your resume." },
  { key: "lens", name: "Seer's Lens", sub: "Skill Gap", route: "/skillgap", x: -6, z: 6.2, color: "#5fe0a0", blurb: "See the skills you're missing." },
  { key: "arena", name: "Trial of Readiness", sub: "Readiness", route: "/readiness", x: 6, z: 6.2, color: "#ff9f5c", blurb: "How ready are you, really?" },
  { key: "hall", name: "Hall of Records", sub: "Profile", route: "/profile", x: -2.9, z: 8.7, color: "#c6a15b", blurb: "Your legend so far." },
  { key: "mailbox", name: "Mailbox", sub: "Feedback", route: "/feedback", x: 2.9, z: 8.7, color: "#ff6bb5", blurb: "Tell us what to build." },
];

export function landmarkForPath(pathname: string): Landmark | null {
  return LANDMARKS.find((l) => pathname === l.route || pathname.startsWith(l.route + "/")) ?? null;
}

export type Focus =
  | { kind: "overview" }
  | { kind: "landmark"; key: LandmarkKey }
  | { kind: "journey" };

export function focusForPath(pathname: string): Focus {
  if (pathname.startsWith("/journey")) return { kind: "journey" };
  const lm = landmarkForPath(pathname);
  if (lm && lm.key !== "gate") return { kind: "landmark", key: lm.key };
  return { kind: "overview" };
}

export function standSpot(lm: Landmark) {
  const from = new THREE.Vector3(lm.x, 0, lm.z);
  const to = new THREE.Vector3(0, 0, 3);
  const d = to.sub(from).normalize();
  return from.add(d.multiplyScalar(lm.key === "citadel" ? 3.4 : 3));
}
