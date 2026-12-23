// Plays the shot list from shots.ts on the shared scene camera.
// It knows nothing about stadium geometry: anchors come in through a Frame.
import * as T from "three";
import { camera, V, mix } from "./core";
import { shots, reference, type Frame, type Shot } from "./shots";
import { stops } from "./navigation";

export function frame(bounds: T.Box3): Frame {
  const size = bounds.getSize(V()),
    s = V(
      size.x / 2 / reference.x,
      bounds.max.y / reference.y,
      size.z / 2 / reference.z,
    ),
    centre = V(stops[4][1].x, 0, stops[4][1].z);
  return {
    bowl: (x, y, z) => V(x * s.x, y * s.y, z * s.z).add(centre),
    at: (i, dx = 0, dy = 0, dz = 0) => stops[i][1].clone().add(V(dx, dy, dz)),
    aim: (i, dx = 0, dy = 0, dz = 0) => stops[i][2].clone().add(V(dx, dy, dz)),
  };
}

const spline = (points: T.Vector3[]) =>
  new T.CatmullRomCurve3(
    points.length > 1 ? points : [points[0], points[0].clone()],
    false,
    "centripetal",
  );

// Mostly linear with soft ends: motion eases but never stops, so cuts stay alive.
const ease = (t: number) => mix(t, t * t * (3 - 2 * t), 0.55);

const target = V();
export class Director {
  index = 0;
  time = 0;
  paused = false;
  shot: Shot = shots[0];
  private path = spline([V()]);
  private look = spline([V()]);
  constructor(
    private f: Frame,
    private tour: Shot[] = shots,
  ) {}
  use(tour: Shot[]) {
    this.tour = tour;
    this.play(0);
  }
  play(i: number) {
    this.index = (i + shots.length) % shots.length;
    this.shot = this.tour[this.index];
    this.path = spline(this.shot.path(this.f));
    this.look = spline(this.shot.look(this.f));
    this.time = 0;
    this.pose();
  }
  // True when this step would finish the shot; the caller cuts before advancing.
  ending(dt: number) {
    return !this.paused && this.time + dt >= this.shot.seconds;
  }
  tick(dt: number) {
    if (!this.paused) this.time += dt;
    this.pose();
  }
  pose() {
    const u = ease(Math.min(1, this.time / this.shot.seconds));
    this.path.getPointAt(u, camera.position);
    camera.lookAt(this.look.getPointAt(u, target));
    camera.fov = mix(this.shot.fov[0], this.shot.fov[1], u);
    camera.updateProjectionMatrix();
  }
}
