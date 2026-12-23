import fs from "node:fs";
import { build } from "esbuild";
import assert from "node:assert/strict";
import * as T from "three";
const source = fs.readFileSync("src/plaza.ts", "utf8");
const model = source.slice(
  source.indexOf("type XY"),
  source.indexOf("// World-aligned"),
);
const js = await build({
  stdin: {
    loader: "ts",
    contents:
      model.replaceAll("export function", "function") + ";return {steps,level}",
  },
  write: false,
});
const { level } = Function("T", js.outputFiles[0].text)(T);
const warnings = [];
let samples = 0;
for (let z = -15; z < 76; z += 0.5) {
  for (let x = -166; x < -97; x += 0.18) {
    let jump = Math.abs(level(x, z) - level(x + 0.09, z));
    if (jump > 0.161) warnings.push(["jump", x, z, jump]);
    samples++;
  }
}
// Inspect both endpoints of every engraved scanline run. All must
// lie on the middle landing even at the outermost feather tips.
const rows = JSON.parse(
  fs.readFileSync("src/inlay.ts", "utf8").split("[][]=")[1].split(";")[0],
);
let endpoints = 0;
for (const [i, row] of rows.entries())
  for (const edge of row) {
    const u = ((edge - 300) * 12.9) / 600,
      v = ((i - 385) * 16.555) / 770;
    const x = -135.5 - u * Math.sin(0.205) - v * Math.cos(0.205),
      z = 25 + u * Math.cos(0.205) - v * Math.sin(0.205);
    assert.equal(level(x, z), -0.8, "Engraving off landing");
    endpoints++;
  }
assert.equal(warnings.length, 0, JSON.stringify(warnings.slice(0, 5)));
console.log("plaza ok", JSON.stringify({ endpoints, samples }));
