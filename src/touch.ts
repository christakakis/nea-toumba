// Touch input for Walk and Drone. Orbit keeps OrbitControls' own gestures
// (one finger rotates, pinch zooms, two fingers pan).
// The left half of the screen spawns a floating stick where the thumb lands;
// any other finger drags to look. Both work at the same time.
import { camera, clamp } from "./core";
import type { Navigator } from "./navigation";

const radius = 52; // px of stick travel at full speed

export function touch(nav: Navigator, canvas: HTMLCanvasElement) {
  const base = document.createElement("div");
  base.id = "stick";
  base.hidden = true;
  base.setAttribute("aria-hidden", "true");
  base.innerHTML = "<i></i>";
  document.body.append(base);
  const knob = base.firstElementChild as HTMLElement,
    looks = new Map<number, { x: number; y: number }>();
  let stick = -1,
    ox = 0,
    oy = 0;
  function drop() {
    stick = -1;
    nav.stick.set(0, 0);
    nav.run = false;
    base.hidden = true;
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !nav.active || nav.mode === 1) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {} // keep tracking even if capture is refused
    if (stick < 0 && e.clientX < innerWidth / 2) {
      stick = e.pointerId;
      ox = e.clientX;
      oy = e.clientY;
      base.style.translate = ox + "px " + oy + "px";
      knob.style.translate = "0 0";
      base.hidden = false;
    } else looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId === stick) {
      let dx = e.clientX - ox,
        dy = e.clientY - oy;
      const d = Math.hypot(dx, dy);
      if (d > radius) {
        dx *= radius / d;
        dy *= radius / d;
      }
      knob.style.translate = dx + "px " + dy + "px";
      nav.stick.set(dx / radius, dy / radius);
      nav.run = d > radius * 1.4;
      nav.dirty = true;
      return;
    }
    const p = looks.get(e.pointerId);
    if (!p || !nav.active) return;
    const k = (0.0045 * camera.fov) / 60;
    camera.rotation.y -= (e.clientX - p.x) * k;
    camera.rotation.x = clamp(camera.rotation.x - (e.clientY - p.y) * k, -1.54, 1.54);
    camera.rotation.z = 0;
    p.x = e.clientX;
    p.y = e.clientY;
    nav.dirty = true;
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId === stick) drop();
    looks.delete(e.pointerId);
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  return () => {
    drop();
    looks.clear();
  };
}
