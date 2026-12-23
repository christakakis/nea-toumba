import { designs, mount, type Design } from "./designs";
import { atmosphere } from "./pyro";
import * as T from "three";
import { scene, camera, coarse, flush, lod, dispose } from "./core";
import { promenade } from "./exterior";
import { roof } from "./roof";
import { bowl, chairs } from "./bowl";
import { pitch } from "./pitch";
import { site } from "./site";
import { setupLight, time, detail } from "./lighting";
import { Navigator, modes } from "./navigation";
import {
  tr,
  Key,
  change,
  lang,
  names,
  sky,
  grades,
  pref,
  save,
} from "./language";
import { Director, frame } from "./director";
import { shots } from "./shots";
import { touch } from "./touch";
import { $, band, languages, loading, svg } from "./ui";
let pyro: ReturnType<typeof atmosphere>;

const symbols = [
  "door",
  "plaza",
  "bowl",
  "field",
  "centre",
  "lower",
  "upper",
  "roof",
  "Drone",
];
const button = (id: Key, icon: string = id, txt = "", attrs = "") =>
  `<button id="${id}" title="${tr(id)}" aria-label="${tr(id)}" ${attrs}>${svg(icon)}${txt}</button>`;

let choosing = false,
  design: Design,
  back = () => {};
let renderer: T.WebGLRenderer,
  nav: Navigator,
  director: Director,
  release = () => {};
const context = new T.Group(),
  stands = new T.Group(),
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
// Without a saved or picked preset, exploration keeps the light of the shot
// the visitor leaves the tour from.
let lighting = pref("sky7", -1, 2),
  lightChosen = lighting >= 0,
  quality = coarse ? 1 : 2, // phones and tablets start on Medium
  applied = -1,
  intro = true,
  ready = false,
  failed = false,
  entered = false,
  guide = !!pref("guide", 1, 1),
  modal = "",
  opener: HTMLElement | null = null,
  stepKey: Key = "starting",
  done = 0,
  bare = false,
  ownFullscreen = false,
  touchUI = coarse,
  settle: { from: number; to: number; t: number } | null = null,
  saved: {
    zone: number;
    mode: number;
    pos: T.Vector3;
    quat: T.Quaternion;
    fov: number;
    target: T.Vector3;
  } | null = null,
  dyn = 1,
  slowFor = 0,
  fastFor = 0,
  struggling = false,
  warned = !!pref("warned", 0, 1);
const menu = $("menu"),
  veil = $("veil") as HTMLCanvasElement;
document.body.classList.toggle("touch", touchUI);

function stage(group: T.Group, fn: () => void) {
  const start = scene.children.length;
  fn();
  flush();
  for (const o of scene.children.slice(start)) group.add(o);
  scene.add(group);
}

// ---------- shared pieces ----------

const effective = () => (intro ? director.shot.light : lighting);
function light(i: number) {
  if (i === applied || !renderer) return;
  if (applied < 0 || !!applied !== !!i) time(renderer, i === 0 ? 0 : 1);
  pyro.enable(i === 2);
  pyro.tick(0, quality);
  applied = i;
  if (nav) nav.dirty = true;
}
// Freeze the current frame into the veil canvas and fade it out over the next one.
function crossfade(ms: number) {
  if (!ready || reduced.matches) return;
  render();
  const c = renderer.domElement;
  veil.width = c.width >> 1;
  veil.height = c.height >> 1;
  veil.getContext("2d")!.drawImage(c, 0, 0, veil.width, veil.height);
  veil.getAnimations().forEach((a) => a.cancel());
  veil.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: ms,
    easing: "cubic-bezier(.45,0,.2,1)",
    fill: "forwards",
  });
}
function fullscreen() {
  return document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
}
let wakeTimer = 0;
function wake() {
  if (!bare) return;
  document.body.classList.add("awake");
  clearTimeout(wakeTimer);
  wakeTimer = window.setTimeout(
    () => document.body.classList.remove("awake"),
    2600,
  );
}
function setBare(on: boolean) {
  if (on === bare) return;
  bare = on;
  document.body.classList.toggle("bare", on);
  $("wake").hidden = !on;
  if (on) {
    close();
    wake();
    if (intro && document.fullscreenEnabled && !document.fullscreenElement)
      document.documentElement
        .requestFullscreen()
        .then(() => (ownFullscreen = true))
        .catch(() => {});
  } else {
    if (ownFullscreen && document.fullscreenElement)
      document.exitFullscreen().catch(() => {});
    ownFullscreen = false;
  }
}

// ---------- interface ----------

function progress() {
  const p = document.querySelector("progress");
  if (!p) return;
  p.value = done;
  $("message").textContent = tr(stepKey);
  $("count").textContent = done + " / 7";
}
function reel() {
  if (!director || !$("reel")) return;
  const pad = (n: number) => String(n).padStart(2, "0");
  $("shot-count").textContent =
    pad(director.index + 1) + "/" + pad(shots.length);
  $("shot-caption").textContent =
    (director.shot.light === 2 ? "Pyroshow · " : "") +
    director.shot.caption[lang];
  const b = $("pause");
  const k: Key = director.paused ? "play" : "pause";
  b.innerHTML = svg(k);
  b.title = tr(k);
  b.setAttribute("aria-label", tr(k));
}
function notice() {
  return struggling
    ? `<p class="notice" role="status">${tr(quality ? "slow" : "slowest")}${
        quality ? `<button id="lower">${tr("useLow")}</button>` : ""
      }</p>`
    : "";
}
function header() {
  $("brand").hidden = intro;
  $("signature").textContent = tr("brand");
  if (!intro) {
    const month = document.createElement("small");
    month.textContent = designs[design].month[lang] + " 2026";
    $("signature").append(month);
  }
  languages(() => {
    show();
    if (modal) populate();
  });
  const full = document.fullscreenEnabled ? button("full") : "";
  $("tools").innerHTML = intro
    ? (ready
        ? button("cinema", "cinema", `<span>${tr("cinema")}</span>`)
        : "") + full
    : button("home", "home", `<span>${tr("home")}</span>`) +
      `<button id="prefs" title="${tr("settings")}" aria-label="${tr("settings")}" aria-haspopup="dialog" aria-expanded="${modal === "settings"}">${svg("sliders")}<span>${tr("settings")}</span></button>` +
      button("shot") +
      button("bare") +
      full;
  if (intro && ready) {
    const button = document.createElement("button");
    button.id = "change-design";
    button.innerHTML =
      "<small>" +
      designs[design].month[lang] +
      " 2026</small><b>" +
      (lang ? "Αλλαγή όψης" : "Change Design") +
      "</b>";
    button.onclick = leave;
    $("tools").prepend(button);
  }
  $("cinema")?.addEventListener("click", () => setBare(true));
  $("bare")?.addEventListener("click", () => setBare(true));
  $("prefs")?.addEventListener("click", (e) =>
    toggle("settings", e.currentTarget as HTMLElement),
  );
  $("home")?.addEventListener("click", home);
  $("shot")?.addEventListener("click", () => {
    render();
    const a = document.createElement("a");
    a.download =
      "Toumba-" + (nav.zone + 1) + "-" + sky[lighting][lang] + ".png";
    a.href = renderer.domElement.toDataURL();
    a.click();
  });
  if (full)
    $("full").onclick = () =>
      fullscreen().catch(() => ($("full").title = tr("blocked")));
  $("wake").textContent = tr("wake");
}
function actions() {
  if (failed)
    return `<p class="error" role="alert">${tr("error")}</p><button id="retry" class="primary">${tr("retry")}</button>`;
  if (!ready) return loading();
  return (
    `<button id="explore" class="primary">${tr("explore")}</button>` +
    (entered ? `<button id="resume">${tr("resume")}</button>` : "") +
    `<button id="choose" aria-haspopup="dialog" aria-expanded="${modal === "location"}">${tr("choose")}</button>` +
    `<button id="settings" aria-haspopup="dialog" aria-expanded="${modal === "settings"}">${tr("settings")}</button>`
  );
}
function show() {
  const focused = document.activeElement?.id;
  header();
  $("home-screen").hidden = !intro;
  $("ui").hidden = intro;
  document.body.classList.toggle("exploring", !intro);
  $("lock").innerText = "Esc   " + tr("unlock");
  if (intro) {
    $("home-screen").innerHTML = band(
      actions(),
      (ready
        ? `<div id="reel" role="group" aria-label="${tr("reel")}">${button("prev")}${button("pause")}${button("next")}<span id="shot-caption"></span><span id="shot-count"></span></div>`
        : "") + notice(),
    );
    $("explore")?.addEventListener("click", () => start());
    $("resume")?.addEventListener("click", () => start(undefined, true));
    $("choose")?.addEventListener("click", (e) =>
      toggle("location", e.currentTarget as HTMLElement),
    );
    $("settings")?.addEventListener("click", (e) =>
      toggle("settings", e.currentTarget as HTMLElement),
    );
    $("retry")?.addEventListener("click", () => location.reload());
    $("prev")?.addEventListener("click", () => cut(director.index - 1));
    $("next")?.addEventListener("click", () => cut(director.index + 1));
    $("pause")?.addEventListener("click", () => {
      director.paused = !director.paused;
      reel();
    });
    progress();
    reel();
  } else {
    $("ui").innerHTML =
      `<footer><div id="route"><button id="location" aria-haspopup="dialog" aria-expanded="${modal === "location"}" aria-label="${tr("places")}: ${nav.zone + 1} ${names[nav.zone][lang]}">` +
      `<kbd>${nav.zone + 1}</kbd> <span>${names[nav.zone][lang]}</span>${svg("up", 16)}</button></div>` +
      `<nav id="modes" aria-label="${tr("mode")}">` +
      modes
        .map(
          (m, i) =>
            `<button id="mode-${i}" title="${tr(m as Key)}" aria-pressed="${nav.mode === i}">${svg(m)}<em>${tr(m as Key)}</em></button>`,
        )
        .join("") +
      `</nav><div id="tips"><section id="keys" aria-label="${tr("help")}"></section>` +
      `<button id="help" aria-label="${tr("help")}" aria-expanded="${guide}" aria-controls="keys">${svg(touchUI ? "hand" : "mouse")}<span>${tr("help")}</span>${svg(guide ? "down" : "up", 16)}</button></div></footer>` +
      (touchUI && nav.mode === 2
        ? `<div id="lift">${button("rise", "up")}${button("descend", "down")}</div>`
        : "") +
      notice();
    modes.forEach(
      (_, i) =>
        ($("mode-" + i).onclick = () => {
          close();
          nav.switch(i);
        }),
    );
    $("location").onclick = (e) =>
      toggle("location", e.currentTarget as HTMLElement);
    $("help").onclick = () => {
      guide = !guide;
      save("guide", Number(guide));
      show();
    };
    for (const [id, v] of [
      ["rise", 1],
      ["descend", -1],
    ] as const) {
      const b = document.getElementById(id);
      if (!b) continue;
      b.onpointerdown = (e) => {
        nav.lift = v;
        try {
          b.setPointerCapture(e.pointerId);
        } catch {}
      };
      b.onpointerup =
        b.onpointercancel =
        b.onlostpointercapture =
          () => (nav.lift = 0);
      b.oncontextmenu = (e) => e.preventDefault();
    }
    $("keys").hidden = !guide;
    $("keys").innerHTML = guideLines()
      .map(([a, k]) => `<div><span>${tr(a)}</span><span>${k}</span></div>`)
      .join("");
  }
  $("lower")?.addEventListener("click", () => {
    setQuality(0);
    show();
  });
  if (focused) document.getElementById(focused)?.focus();
}
function guideLines(): [Key, string][] {
  const k = (...t: string[]) => t.map((x) => `<kbd>${x}</kbd>`).join("");
  if (touchUI)
    return nav.mode === 1
      ? [
          ["rotate", tr("gOne")],
          ["zoom", tr("gPinch")],
          ["pan", tr("gTwo")],
        ]
      : [
          ["move", tr("gLeft")],
          ["fast", tr("gEdge")],
          ["look", tr("gRight")],
          ...(nav.mode === 2
            ? ([["up", tr("gButtons")]] as [Key, string][])
            : []),
        ];
  if (nav.mode === 1)
    return [
      ["rotate", tr("drag")],
      ["zoom", tr("wheel")],
      ["pan", tr("right")],
      ["reset", k("9")],
      ["bare", k("H")],
    ];
  const lines: [Key, string][] = [
    ["move", k("W", "A", "S", "D")],
    ["fast", k("Shift")],
    ["look", document.pointerLockElement ? tr("mouse") : tr("drag")],
    ["capture", tr("click")],
    ["unlock", k("Esc")],
    ["bare", k("H")],
  ];
  if (nav.mode === 2)
    lines.splice(2, 0, ["up", k("E", "Q")], ["speed", tr("wheel")]);
  return lines;
}

// ---------- flow ----------

function start(i?: number, resume = false) {
  if (!ready) return;
  crossfade(900);
  close();
  setBare(false);
  if (!resume && !lightChosen) lighting = director.shot.light;
  if (resume && saved) restore(saved);
  else {
    nav.go(i ?? director.shot.enter);
    if (!reduced.matches) {
      // Arrive with a short dolly-zoom settle instead of a hard cut.
      settle = { from: camera.fov + 9, to: camera.fov, t: 0 };
      camera.fov = settle.from;
      camera.updateProjectionMatrix();
    }
  }
  intro = false;
  entered = true;
  light(lighting);
  nav.active = true;
  nav.orbit.enabled = nav.mode === 1;
  nav.dirty = true;
  show();
}
function restore(s: NonNullable<typeof saved>) {
  nav.go(s.zone);
  nav.mode = s.mode;
  camera.position.copy(s.pos);
  camera.quaternion.copy(s.quat);
  camera.fov = s.fov;
  camera.updateProjectionMatrix();
  nav.targetHeight = s.pos.y;
  nav.orbit.target.copy(s.target);
  nav.orbit.enabled = s.mode === 1;
  if (s.mode === 1) nav.orbit.update();
}
function home() {
  saved = {
    zone: nav.zone,
    mode: nav.mode,
    pos: camera.position.clone(),
    quat: camera.quaternion.clone(),
    fov: camera.fov,
    target: nav.orbit.target.clone(),
  };
  crossfade(900);
  close();
  setBare(false);
  intro = true;
  settle = null;
  nav.active = false;
  nav.keys.clear();
  nav.velocity.setScalar(0);
  nav.drag = false;
  nav.orbit.enabled = false;
  release();
  document.exitPointerLock?.();
  director.play(director.index + 1);
  light(effective());
  show();
  $("explore")?.focus();
}
function cut(i: number, auto = false) {
  crossfade(auto ? 1500 : 700);
  director.play(i);
  light(effective());
  nav.dirty = true;
  reel();
  if (modal === "settings" && !lightChosen)
    menu
      .querySelectorAll<HTMLElement>('[data-k="light"]')
      .forEach((b, i) => b.setAttribute("aria-pressed", String(i === applied)));
}
function close() {
  modal = "";
  const inside = menu.contains(document.activeElement);
  menu.hidden = true;
  if (nav) nav.active = !intro && ready;
  document
    .querySelectorAll("[aria-expanded][aria-haspopup]")
    .forEach((b) => b.setAttribute("aria-expanded", "false"));
  if (inside) opener?.focus();
}
function toggle(at: string, from?: HTMLElement) {
  if (modal === at) {
    close();
    return;
  }
  opener = from ?? null;
  modal = at;
  if (nav && at !== "location") {
    nav.keys.clear();
    nav.velocity.setScalar(0);
    nav.active = false;
  } else if (nav) nav.active = !intro;
  populate();
  (
    menu.querySelector<HTMLElement>(
      '[aria-current="true"],[aria-pressed="true"]',
    ) ?? menu.querySelector("button")
  )?.focus({ preventScroll: true });
}
function populate() {
  menu.hidden = false;
  menu.dataset.at = modal;
  menu.className = intro ? "start-menu" : "";
  document
    .querySelectorAll("[aria-haspopup]")
    .forEach((b) => b.setAttribute("aria-expanded", "false"));
  opener?.setAttribute("aria-expanded", "true");
  const title = tr(
    modal === "settings" ? "settings" : intro ? "choose" : "places",
  );
  // [value, label] pairs, so Greek can lead the language row.
  const section = (
    k: "quality" | "light" | "lang",
    options: (readonly [number, string])[],
    active: number,
  ) =>
    `<section><h3 id="set-${k}">${tr(k)}</h3><div class="options" role="group" aria-labelledby="set-${k}">` +
    options
      .map(
        ([i, name]) =>
          `<button data-k="${k}" data-i="${i}" aria-pressed="${i === active}">${name}</button>`,
      )
      .join("") +
    "</div></section>";
  const named = (labels: string[][]) =>
    labels.map((n, i) => [i, n[lang]] as const);
  menu.setAttribute("aria-label", title);
  menu.innerHTML =
    `<h2><span>${title}${modal === "location" ? "<small>" + designs[design].month[lang] + " 2026</small>" : ""}</span><button id="dismiss" aria-label="${tr("close")}">${svg("close")}</button></h2>` +
    (modal === "settings"
      ? section("quality", named(grades), quality) +
        section(
          "light",
          named(sky),
          intro && !lightChosen ? director.shot.light : lighting,
        ) +
        section(
          "lang",
          [
            [1, "Ελληνικά"],
            [0, "English"],
          ],
          lang,
        )
      : names
          .map(
            (n, i) =>
              `<button data-k="location" data-i="${i}" aria-current="${i === (intro ? director.shot.enter : nav.zone)}"><kbd>${i + 1}</kbd>${svg(symbols[i])}<span>${n[lang]}</span></button>`,
          )
          .join(""));
  $("dismiss").onclick = close;
  menu.querySelectorAll<HTMLButtonElement>("[data-k]").forEach(
    (el) =>
      (el.onclick = () => {
        const i = Number(el.dataset.i),
          k = el.dataset.k!;
        if (k === "location") {
          if (intro) start(i);
          else {
            close();
            nav.go(i);
          }
          return;
        }
        if (k === "lang") change(i);
        else if (k === "quality") setQuality(i);
        else {
          save("sky7", i);
          lighting = i;
          lightChosen = true;
          light(i);
        }
        show();
        populate();
        menu
          .querySelector<HTMLElement>(`[data-k="${k}"][data-i="${i}"]`)
          ?.focus();
      }),
  );
}

document.addEventListener("keydown", (e) => {
  if (choosing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (modal) close();
    else if (bare) setBare(false);
    return;
  }
  if (/^[1-9]$/.test(e.key) && modal === "location") {
    if (intro || menu.contains(e.target as Node)) {
      e.stopImmediatePropagation();
      if (intro) start(+e.key - 1);
      else {
        close();
        nav.go(+e.key - 1);
      }
    } else close();
    return;
  }
  if (
    !ready ||
    modal ||
    (e.target as Element).closest?.("input,textarea,select")
  )
    return;
  if (e.code === "KeyH" || (intro && e.code === "KeyC")) setBare(!bare);
  if (!intro) return;
  const control = (e.target as Element).closest?.("button,a");
  if (e.code === "Space" && !control) {
    e.preventDefault();
    director.paused = !director.paused;
    reel();
  }
  if (e.key === "ArrowRight") cut(director.index + 1);
  if (e.key === "ArrowLeft") cut(director.index - 1);
  if (/^[1-9]$/.test(e.key)) start(+e.key - 1);
});
document.addEventListener("pointerdown", (e) => {
  if (!(e.target as Element).closest("button,#menu,a")) close();
});
// Instructions follow the input the visitor is actually using.
window.addEventListener(
  "pointerdown",
  (e) => {
    const t = e.pointerType === "touch";
    if (t === touchUI) return;
    touchUI = t;
    document.body.classList.toggle("touch", t);
    if (ready && !intro) show();
  },
  true,
);
window.addEventListener("pointermove", wake, { passive: true });
window.addEventListener("pointerdown", wake, { passive: true });
$("wake").onclick = () => setBare(false);
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && ownFullscreen) {
    ownFullscreen = false;
    setBare(false);
  }
});
document.addEventListener("pointerlockchange", () => {
  $("lock").hidden = !document.pointerLockElement;
  if (nav && !intro) show();
});

// ---------- rendering ----------

function resize() {
  renderer.setPixelRatio(
    Math.min(
      [0.85, 1.35, 2][quality],
      devicePixelRatio * [0.72, 1, 1.5][quality],
    ) * dyn,
  );
  // Not innerWidth: pinch-zooming the interface on iOS changes that value.
  const { clientWidth: w, clientHeight: h } = $("viewer");
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  nav.dirty = true;
}
function setQuality(q: number) {
  quality = q;
  struggling = false;
  detail(renderer, q);
  resize();
}
// Dynamic resolution: trade pixels for frame rate during continuous motion.
function adapt(s: number) {
  if (s > 0.5) return;
  if (s > 1 / 33) {
    slowFor += s;
    fastFor = 0;
  } else {
    slowFor = Math.max(0, slowFor - s);
    if (s < 1 / 50) fastFor += s;
  }
  if (slowFor > 2) {
    slowFor = 0;
    if (dyn > 0.55) {
      dyn = Math.max(0.55, dyn * 0.85);
      resize();
    } else if (!warned && !bare) {
      // Shown once per browser, for five seconds.
      warned = struggling = true;
      save("warned", 1);
      show();
      setTimeout(() => {
        struggling = false;
        document.querySelector(".notice")?.remove();
      }, 5000);
    }
  } else if (fastFor > 6 && dyn < 1) {
    fastFor = 0;
    dyn = Math.min(1, dyn / 0.85);
    resize();
  }
}
function render() {
  const scope = intro
    ? director.shot.scope
    : nav.mode !== 0
      ? "all"
      : nav.zone >= 2
        ? "interior"
        : "exterior";
  // Reserve precision for panel joints and floor inlays in distant views.
  const near =
    !intro && nav.mode === 0
      ? 0.16
      : Math.min(1.6, 0.15 + Math.max(0, camera.position.y - 43) * 0.019);
  if (near !== camera.near) {
    camera.near = near;
    camera.updateProjectionMatrix();
  }
  context.visible = scope !== "interior";
  stands.visible = scope !== "exterior";
  // Regenerate the cached map after changing the visible set of shadow casters.
  const mask = scope === "interior" ? 1 : scope === "exterior" ? 2 : 3;
  if (scene.userData.visibleMask !== mask) {
    renderer.shadowMap.needsUpdate = true;
    scene.userData.visibleMask = mask;
  }
  for (const c of chairs) {
    const d = c.near.boundingSphere!.distanceToPoint(camera.position);
    c.near.visible = d < [13, 34, 69][quality];
    c.far.visible = !c.near.visible;
  }
  for (const { object, range } of lod)
    object.visible =
      (object as T.InstancedMesh).boundingSphere!.distanceToPoint(
        camera.position,
      ) <
      range * (quality + 0.8);
  // Inside the bowl, draw it before the facade and city it hides.
  const { x, y, z } = camera.position;
  stands.renderOrder = Math.abs(x) < 80 && Math.abs(z) < 100 && y < 60 ? -1 : 0;
  if (!coarse) prepass();
  renderer.render(scene, camera);
  renderer.autoClear = true;
  nav.dirty = false;
}
// Desktop GPUs lay down depth first, so each pixel runs the costly material
// shader once. Mobile GPUs already reject hidden pixels in their tiles.
const depthOnly = [T.FrontSide, T.BackSide, T.DoubleSide].map(
    (side) => new T.MeshBasicMaterial({ colorWrite: false, fog: false, side }),
  ),
  solids: { mesh: T.Mesh; material: T.Material }[] = [];
function prepass() {
  if (!solids.length)
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const m = o.material as T.Material;
      if (m.transparent || m.alphaTest || m instanceof T.ShaderMaterial)
        o.layers.set(1);
      else solids.push({ mesh: o, material: m });
    });
  const due = renderer.shadowMap.needsUpdate;
  renderer.shadowMap.needsUpdate = false;
  for (const { mesh, material } of solids)
    mesh.material = depthOnly[material.side];
  camera.layers.set(0);
  renderer.render(scene, camera);
  for (const { mesh, material } of solids) mesh.material = material;
  camera.layers.enable(1);
  renderer.shadowMap.needsUpdate = due;
  renderer.autoClear = false;
}
async function status(n: number, msg: Key) {
  done = n;
  stepKey = msg;
  progress();
  await new Promise((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 0)),
  );
}
// Compile every shader before the first frame. Browsers with parallel
// compilation do this off the main thread, and the bar follows it.
async function prepare() {
  resize();
  detail(renderer, quality);
  for (const i of [0, effective()]) {
    light(i);
    renderer.compile(scene, camera);
  }
  const programs = renderer.info.programs as unknown as {
    isReady(): boolean;
  }[];
  for (;;) {
    const n = programs.filter((p) => p.isReady()).length;
    document.querySelector("progress")!.value = 6 + n / programs.length;
    if (n === programs.length) break;
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
  // One hidden Pyroshow frame uploads its textures before the tour needs them.
  light(2);
  render();
  light(effective());
  render();
}
function fail(e?: unknown) {
  if (e) console.error(e);
  failed = true;
  ready = false;
  intro = true;
  if (nav) nav.active = false;
  setBare(false);
  close();
  show();
}
async function run() {
  renderer = new T.WebGLRenderer({
    // High-density touch screens hide aliasing; skip MSAA there to save fill rate.
    antialias: !(coarse && devicePixelRatio >= 2),
    powerPreference: "high-performance",
    alpha: false,
  });
  $("viewer").append(renderer.domElement);
  await status(0, "exterior");
  promenade();
  await status(1, "roof");
  roof();
  await status(2, "bowl");
  flush();
  mount(design);
  stage(stands, bowl);
  await status(3, "pitch");
  stage(stands, pitch);
  await status(4, "site");
  stage(context, site);
  await status(5, "lights");
  pyro = atmosphere();
  setupLight(renderer);
  nav = new Navigator(renderer.domElement, () => ready && show());
  nav.go(8);
  nav.active = false;
  nav.orbit.enabled = false;
  nav.onJump = () => {
    if (!intro) crossfade(500);
  };
  release = touch(nav, renderer.domElement);
  director = new Director(
    frame(new T.Box3().setFromObject(stands)),
    designs[design].tour,
  );
  director.play(0);
  director.paused = reduced.matches;
  await status(6, "preview");
  await prepare();
  window.addEventListener("resize", resize);
  // Let the GPU signal completion while leaving the DOM responsive.
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (fence) {
    gl.flush();
    while (
      gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED &&
      !gl.isContextLost()
    )
      await new Promise((resolve) => setTimeout(resolve, 30));
    gl.deleteSync(fence);
  }
  if (gl.isContextLost()) throw Error("WebGL");
  ready = true;
  stepKey = "ready";
  done = 7;
  document.body.classList.add("live");
  show();
  // Phones drop the context in the background. Three re-uploads everything
  // when the browser gives it back; ask for a reload only if it does not.
  let lost = 0;
  renderer.domElement.addEventListener("webglcontextlost", () => {
    lost = window.setTimeout(fail, 6000);
  });
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    clearTimeout(lost);
    renderer.shadowMap.needsUpdate = true;
    nav.dirty = true;
    if (!failed) return;
    failed = false;
    ready = true;
    light(effective());
    if (!choosing) show();
  });

  let last = performance.now(),
    streak = false,
    smoke = 0;
  function loop(t: number) {
    requestAnimationFrame(loop);
    // 120 Hz phones: every second frame saves battery and heat.
    if (coarse && t - last < 10) return;
    const raw = (t - last) / 1000,
      dt = Math.max(0.001, Math.min(0.075, raw));
    last = t;
    if (failed || choosing) return;
    if (intro) {
      if (!director.paused) {
        if (director.ending(dt)) cut(director.index + 1, true);
        else director.tick(dt);
        nav.dirty = true;
      }
    } else {
      if (nav.active) nav.tick(dt);
      if (settle) {
        settle.t = Math.min(1, settle.t + dt / 1.1);
        const e = 1 - (1 - settle.t) ** 3;
        camera.fov = settle.from + (settle.to - settle.from) * e;
        camera.updateProjectionMatrix();
        nav.dirty = true;
        if (settle.t === 1) settle = null;
      }
    }
    // Smoke alone redraws at 30 fps. It holds still while the tour is paused.
    smoke += raw;
    if (
      applied === 2 &&
      !(intro && director.paused) &&
      (nav.dirty || smoke > 1 / 31)
    ) {
      pyro.tick(Math.min(smoke, 0.24), quality);
      smoke = 0;
      nav.dirty = true;
    }
    if (nav.dirty) {
      render();
      if (streak) adapt(raw);
      streak = true;
    } else streak = false;
  }
  requestAnimationFrame(loop);
  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) {
      nav.orbit.dispose();
      pyro.dispose();
      dispose();
      renderer.dispose();
    }
  });
}
// Back to the selection screen. The scene stays in memory and stops drawing.
function leave() {
  choosing = true;
  close();
  setBare(false);
  veil.getAnimations().forEach((a) => a.cancel());
  back();
}
export function open(key: Design, picker: () => void) {
  choosing = false;
  back = picker;
  const changed = key !== design;
  design = key;
  if (!renderer) {
    show();
    run().catch(fail);
    return;
  }
  try {
    if (changed) {
      solids.length = 0;
      mount(design);
      nav.keys.clear();
      nav.velocity.setScalar(0);
      saved = null;
      entered = false;
      detail(renderer, quality);
      renderer.shadowMap.needsUpdate = true;
      renderer.renderLists.dispose();
      renderer.resetState();
    }
    director.use(designs[design].tour);
    director.paused = reduced.matches;
    light(effective());
    resize();
    render();
    // Refresh on the next animation frame too, even if reduced motion has
    // paused the reel. The browser may have resized the canvas or restored
    // the drawing surface while it was hidden by the picker.
    nav.dirty = true;
    show();
  } catch (e) {
    fail(e);
  }
}
