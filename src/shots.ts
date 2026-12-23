// Cinematic shot list for the main menu, in playback order. Pure data: no
// rendering code here.
//
// Positions are written in metres for the v6 stadium and pass through one of
// two helpers that keep them valid when the model changes:
//   bowl(x, y, z)  relative to the centre spot, scaled by the bowl bounds
//   at(stop, dx, dy, dz)  offset from a teleport destination (navigation.ts)
// See docs/Cinematics.md for how to add or retune a shot.
import type { Vector3 } from "three";

export type Frame = {
  bowl: (x: number, y: number, z: number) => Vector3;
  at: (stop: number, dx?: number, dy?: number, dz?: number) => Vector3;
  aim: (stop: number, dx?: number, dy?: number, dz?: number) => Vector3;
};
export type Shot = {
  id: string;
  caption: [string, string]; // English, Greek
  seconds: number;
  fov: [number, number];
  path: (f: Frame) => Vector3[]; // camera spline (Catmull-Rom, centripetal)
  look: (f: Frame) => Vector3[]; // look-target spline, same timing
  enter: number; // teleport destination Explore starts from during this shot
  scope: "interior" | "exterior" | "all"; // which scene groups need drawing
  light: 0 | 1 | 2; // Day, Night or Pyroshow
};

// Half-extents (x, z) and height (y) of the v6 stands group, which the metre
// values below were authored against. Shots scale with the live bounds.
export const reference = { x: 80.86, z: 100.7, y: 39.6 };

export const shots: Shot[] = [
  {
    id: "descent",
    caption: ["Descent", "Κάθοδος"],
    seconds: 14,
    fov: [60, 54],
    path: (f) => [
      f.bowl(80, 110, 140),
      f.bowl(45, 75, 80),
      f.bowl(15, 32, 30),
      f.bowl(5, 12, 8),
    ],
    look: (f) => [f.bowl(0, 0, 0), f.bowl(0, 8, -40), f.bowl(0, 12, -70)],
    enter: 2,
    scope: "all",
    light: 1,
  },
  {
    id: "aerial-reveal",
    caption: ["Aerial reveal", "Εναέρια άποψη"],
    seconds: 14,
    fov: [44, 40],
    path: (f) => [
      f.bowl(-300, 40, 180),
      f.bowl(-250, 105, 150),
      f.bowl(-205, 165, 120),
    ],
    look: (f) => [f.bowl(0, 0, 0), f.bowl(0, 12, 0)],
    enter: 8,
    scope: "all",
    light: 1,
  },
  {
    id: "bowl-reveal",
    caption: ["Stadium interior", "Εσωτερικό"],
    seconds: 13,
    fov: [58, 52],
    path: (f) => [f.bowl(0, 2.5, 22), f.bowl(0, 12, 34), f.bowl(0, 26, 44)],
    look: (f) => [f.bowl(0, 8, -64), f.bowl(0, 14, -64)],
    enter: 4,
    scope: "all",
    light: 1,
  },
  {
    id: "pyro-sky",
    caption: ["Skyline", "Ορίζοντας"],
    seconds: 15,
    fov: [47, 42],
    path: (f) => [
      f.bowl(-153, 126, 207),
      f.bowl(-209, 141, 136),
      f.bowl(-237, 151, 66),
    ],
    look: (f) => [f.bowl(0, 22, -4)],
    enter: 8,
    scope: "all",
    light: 2,
  },
  {
    id: "plaza-wide",
    caption: ["Plaza", "Πλατεία"],
    seconds: 13,
    fov: [58, 58],
    path: (f) => [
      f.at(1, -17, 26, 6),
      f.at(1, -14, 22, -9),
      f.at(1, -10, 16, -20),
    ],
    look: (f) => [f.aim(1, -21, -4, 12), f.aim(1, -17, -4, 1)],
    enter: 1,
    scope: "exterior",
    light: 0,
  },
  {
    id: "roof-flyover",
    caption: ["Roof", "Στέγη"],
    seconds: 13,
    fov: [58, 58],
    path: (f) => [
      f.bowl(-130, 72, -30),
      f.bowl(-40, 64, -10),
      f.bowl(40, 62, 10),
      f.bowl(130, 70, 30),
    ],
    look: (f) => [
      f.bowl(-60, 20, -15),
      f.bowl(30, 15, 0),
      f.bowl(110, 20, 20),
      f.bowl(190, 30, 40),
    ],
    enter: 7,
    scope: "all",
    light: 2,
  },
  {
    id: "upper-tiers",
    caption: ["Upper tier", "Άνω διάζωμα"],
    seconds: 14,
    fov: [55, 55],
    path: (f) => [f.bowl(56, 24, 36), f.bowl(56, 24, 0), f.bowl(56, 24, -34)],
    look: (f) => [f.bowl(-70, 18, 20), f.bowl(-70, 18, -20)],
    enter: 6,
    scope: "interior",
    light: 1,
  },
  {
    id: "pyro-high",
    caption: ["Upper tier", "Άνω διάζωμα"],
    seconds: 12,
    fov: [54, 51],
    path: (f) => [f.bowl(52, 26, 34), f.bowl(48, 25, 8)],
    look: (f) => [f.bowl(-19, 9, -20), f.bowl(-22, 11, -50)],
    enter: 6,
    scope: "interior",
    light: 2,
  },
  {
    id: "bowl-sweep",
    caption: ["The stands", "Κερκίδες"],
    seconds: 12,
    fov: [60, 60],
    path: (f) => [
      f.bowl(30, 28, -30),
      f.bowl(34, 27, 0),
      f.bowl(30, 26, 30),
      f.bowl(0, 25, 44),
    ],
    look: (f) => [
      f.bowl(-60, 8, 30),
      f.bowl(-60, 8, 0),
      f.bowl(-40, 8, -40),
      f.bowl(0, 8, -80),
    ],
    enter: 2,
    scope: "all",
    light: 0,
  },
  {
    id: "pitch-hover",
    caption: ["Pitch", "Γήπεδο"],
    seconds: 12,
    fov: [50, 50],
    path: (f) => [f.bowl(-20, 4, -30), f.bowl(0, 3.5, -34), f.bowl(20, 4, -30)],
    look: (f) => [f.bowl(0, 10, -80)],
    enter: 4,
    scope: "interior",
    light: 1,
  },
];
