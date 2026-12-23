import * as T from "three";
import { scene, flush, lod } from "./core";
import { december } from "./exterior";
import { solar } from "./solar";
import { covering } from "./roof";
import { september, septemberAccess, septemberTour } from "./september";
import { lightSurfaces, wash } from "./lighting";
import { shots } from "./shots";
import { standardAccess, useAccess } from "./navigation";

export const designs = {
  september2026: {
    month: ["September", "Σεπτέμβριος"],
    wash: 0.32,
    build: september,
    tour: septemberTour,
    access: septemberAccess,
  },
  december2026: {
    month: ["December", "Δεκέμβριος"],
    wash: 1,
    build: () => {
      covering(40);
      december();
      solar();
    },
    tour: shots,
    access: standardAccess,
  },
};
export type Design = keyof typeof designs;

type Resource = T.Material | T.Texture | T.BufferGeometry | T.InstancedMesh;
function resources(root: T.Object3D) {
  const set = new Set<Resource>();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    set.add(o.geometry);
    if (o instanceof T.InstancedMesh) set.add(o);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      set.add(m);
      for (const v of Object.values(m)) if (v instanceof T.Texture) set.add(v);
    }
  });
  return set;
}

// Keep one set of GPU buffers. Shared box/cylinder geometries, the shop glass,
// signage textures and all city batches can still be referenced outside this group.
let active: T.Group | undefined;
export function mount(key: Design) {
  if (active?.name === key) return;
  if (active) {
    const old = active;
    old.removeFromParent();
    for (let i = lod.length - 1; i >= 0; i--)
      if (lod[i].object.parent === old) lod.splice(i, 1);
    const shared = resources(scene);
    for (const item of resources(old)) if (!shared.has(item)) item.dispose();
    old.clear();
  }
  const group = new T.Group();
  group.name = key;
  const first = scene.children.length;
  designs[key].build();
  flush();
  for (const child of scene.children.slice(first)) group.add(child);
  scene.add(group);
  useAccess(designs[key].access);
  wash.value = designs[key].wash;
  lightSurfaces(group);
  active = group;
}
