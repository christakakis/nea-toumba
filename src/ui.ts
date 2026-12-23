import { change, lang, tr } from "./language";

export const $ = (id: string) => document.getElementById(id)!;
const icons: Record<string, string> = {
  sliders:
    "M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11 M10 4v4h4V4zM15 10v4h4v-4zM6 16v4h4v-4z",
  shot: "M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  full: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  Walk: "M15 4a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 1 1 3.4 0 M6 13l1-4 5-2 4 5 4 1 M12 7l-2 7 5 3 1 5 M10 14l-2 5-4 2",
  Orbit:
    "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M5 10c-6 5-3 10 8 6s10-11 0-9 M20 5l1.7 3-3 1",
  Drone:
    "M2 5h7m6 0h7M5.5 5v5h13V5M7 10l2 5h6l2-5 M14 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  pin: "M19 10q0 5-7 12Q5 15 5 10a7 7 0 0 1 14 0 M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  home: "M4 5h16M4 12h16M4 19h16",
  close: "M6 6l12 12M6 18 18 6",
  mouse: "M5 8a7 7 0 0 1 14 0v8a7 7 0 0 1-14 0zM12 5v4",
  hand: "M9 11V5a1.5 1.5 0 0 1 3 0v5m0-1a1.5 1.5 0 0 1 3 0v1m0 0a1.5 1.5 0 0 1 3 0v4a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-3-4a1.5 1.5 0 0 1 2.3-1.9L9 15",
  door: "M4 20V4h16v16M8 20V8h8v12M12 9v11",
  plaza: "M2 14l10-6 10 6-10 6zM12 12V3M9 6h6",
  bowl: "M2 8q10-6 20 0l-2 10q-8 4-16 0zM2 8q10 6 20 0M8 11l1 8m7-8-1 8",
  field: "M2 5h20v14H2zM12 5v14m3-7a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  centre: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 2v20M14 12h-4",
  lower: "M2 19h6v-5h6V9h6V4M3 4v6m-3-3 3 3 3-3",
  upper: "M2 19h6v-5h6V9h6V4M4 10V4m-3 3 3-3 3 3",
  roof: "M2 12 12 4l10 8M6 10v9h12v-9M3 20h18",
  prev: "M15 6l-6 6 6 6",
  next: "M9 6l6 6-6 6",
  pause: "M8 5v14M16 5v14",
  play: "M7 5l12 7-12 7z",
  cinema: "M3 5h18v14H3z M7 5v14M17 5v14M3 9h4m10 0h4M3 15h4m10 0h4",
  bare: "M3 3l18 18 M10.6 6.1Q11.3 6 12 6c6 0 10 6 10 6a17 17 0 0 1-3 3.5M6.6 6.6C3.8 8.4 2 12 2 12s4 6 10 6q2.3 0 4.3-1",
  ext: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
};
export function svg(key: string, size = 19) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="${icons[key]}"/></svg>`;
}
export const loading = () =>
  `<div class="progress"><p role="status"><span id="message">${tr("starting")}</span><b id="count">0 / 7</b></p><progress max="7" value="0" aria-label="${tr("starting")}"></progress></div>`;
// Title, actions and credit of the main menu, also shown while loading.
export const band = (actions: string, extra = "") =>
  `<div class="band"><div class="title"><h1>${tr("brand")}</h1><p>${tr("tagline")}</p></div>` +
  `<div class="actions">${actions}</div>` +
  extra +
  `<p class="credit">${tr("credit")}<a href="https://christakakis.github.io/" target="_blank" rel="noopener">${tr("author")}${svg("ext", 13)}<span class="sr">${tr("newTab")}</span></a></p></div>`;
export function languages(changed: () => void) {
  $("language").setAttribute("aria-label", tr("lang"));
  $("language")
    .querySelectorAll("button")
    .forEach((el, i) => {
      el.setAttribute("aria-pressed", String(i === lang));
      el.onclick = () => {
        change(i);
        changed();
      };
    });
}
