import { Vec, pi, clamp } from "./core";
import { occupied } from "./emblem";
export function heraldry(x: number, r: number) {
  // Use one continuous emblem coordinate system through the landing.
  // Narrow the tips slightly so the outer aisles frame the spread wings.
  const row = r < 25 ? r : r - 1.1;
  return occupied(x / (24.55 + row * 0.104), (52.95 - row) / 51.6);
}
// Signs run left to right as seen from the centre spot. One glyph per bay.
const letters: Record<string, string[]> = {
  Π: [
    "11111",
    "11111",
    "10001",
    "10001",
    "10001",
    "10001",
    "10001",
    "10001",
    "10001",
  ],
  Α: [
    "01110",
    "11111",
    "10001",
    "10001",
    "11111",
    "11111",
    "10001",
    "10001",
    "10001",
  ],
  Ο: [
    "01110",
    "11011",
    "10001",
    "10001",
    "10001",
    "10001",
    "10001",
    "11011",
    "01110",
  ],
  Κ: [
    "10001",
    "10001",
    "10011",
    "10110",
    "11100",
    "10110",
    "10011",
    "10001",
    "10001",
  ],
  "1": [
    "00110",
    "01110",
    "11110",
    "00110",
    "00110",
    "00110",
    "00110",
    "00110",
    "11111",
  ],
  "9": [
    "01110",
    "11011",
    "10001",
    "11001",
    "01111",
    "00001",
    "00001",
    "10011",
    "01110",
  ],
  "2": [
    "01110",
    "11011",
    "10001",
    "00001",
    "00011",
    "00110",
    "01100",
    "11000",
    "11111",
  ],
  "6": [
    "01110",
    "11011",
    "10000",
    "10000",
    "11110",
    "11001",
    "10001",
    "11011",
    "01110",
  ],
};
export function signage(j: number, r: number, u: number) {
  // West has 21 chairs in a full row. Sample the stems at individual
  // chair centres so diagonal strokes are not quantized to a five-cell grid.
  if (j >= 37 && j <= 40 && r >= 29 && r <= 45) {
    const x = ((u - 0.5) * 12.875) / 4.66,
      y = (45 - r) / 16;
    const a = Math.abs(x);
    if (a > 1) return false;
    switch ("ΠΑΟΚ"[j - 37]) {
      case "Π":
        return a > 0.58 || y < 0.17;
      case "Α":
        return (
          a <= 0.29 + 0.74 * y &&
          (a >= 0.74 * y - 0.15 || (y >= 0.56 && y <= 0.71))
        );
      case "Ο": {
        const distance =
          Math.pow(a, 2.7) + Math.pow(Math.abs(2 * y - 1) * 0.92, 2.7);
        return distance <= 1.06 && distance > 0.235;
      }
      case "Κ":
        return (
          x < -0.58 ||
          (y < 0.58 && Math.abs(x - (0.8 - y * 2.85)) < 0.32) ||
          (y > 0.4 && Math.abs(x - (2.53 * y - 1.78)) < 0.29)
        );
    }
  }
  const east = j >= 13 && j <= 16,
    south = j >= 25 && j <= 28;
  if (!east && !south) return false;
  const glyph = east ? "ΠΑΟΚ"[j - 13] : "1926"[j - 25];
  return (
    letters[glyph][Math.floor(((east ? 44 : 21) - r) / 2)]?.[
      Math.floor(((u - 0.14) * 5) / 0.72)
    ] === "1"
  );
}
export function fanProfile(points: Vec[], r: number) {
  const amount = r / 57;
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      station = Math.min(i, points.length - i + 6);
    if (station <= 6) {
      p.x *= 1 + 0.365 * amount;
      p.z += 1.24 * amount * (p.x / 45) ** 2;
    } else if (station < 11) {
      // Ease the meeting line inward towards the top on the shared
      // corner generator. The two banks use identical endpoints.
      let t = (station - 6) / 5;
      if (station === 8) {
        const radius = Math.hypot(Math.abs(p.x) - 33, p.z + 51.5);
        t = (2 - 0.32 * clamp(r / 47, 0, 1)) / 5;
        p.x = Math.sign(p.x) * (33 + radius * Math.sin((t * pi) / 2));
        p.z = -51.5 - radius * Math.cos((t * pi) / 2);
      }
      p.x += Math.sign(p.x) * amount * 12 * (1 - t) ** 1.62;
      p.z += amount * 1.24 * (1 - t);
    }
  }
  return points;
}
export function bankRows(j: number) {
  return j < 6 ? 57 : 47;
}
