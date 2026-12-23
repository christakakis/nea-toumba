// The tour order and its lighting are fixed, and the layout must be complete.
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const js = await build({
  entryPoints: ["src/shots.ts"],
  format: "esm",
  write: false,
});
const { shots } = await import(
  "data:text/javascript," + encodeURIComponent(js.outputFiles[0].text)
);
const presets = ["Day", "Night", "Pyroshow"];
assert.deepEqual(
  shots.map((s) => [s.id, presets[s.light]]),
  [
    ["descent", "Night"],
    ["aerial-reveal", "Night"],
    ["bowl-reveal", "Night"],
    ["pyro-sky", "Pyroshow"],
    ["plaza-wide", "Day"],
    ["roof-flyover", "Pyroshow"],
    ["upper-tiers", "Night"],
    ["pyro-high", "Pyroshow"],
    ["bowl-sweep", "Day"],
    ["pitch-hover", "Night"],
  ],
);
const { objects, removedIds } = JSON.parse(
  readFileSync("environment-layout.json"),
);
const ids = new Map(objects.map((o) => [o.id, o]));
assert.equal(ids.size, objects.length, "duplicate id");
for (const id of removedIds) assert(!ids.has(id), "removed object is back: " + id);
for (const o of objects)
  if (o.parentBed) assert.equal(ids.get(o.parentBed)?.type, "bed", o.id);
console.log("tour and layout ok", JSON.stringify({ shots: shots.length, objects: objects.length }));
