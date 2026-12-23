import type { Design } from "./designs";
import { tr, type Key } from "./language";
import { $, band, languages, loading } from "./ui";

// The selection screen is static HTML. The 3D viewer is a separate download,
// so this screen never waits for it and no scene exists until a design is picked.
const cards = document.querySelectorAll<HTMLButtonElement>(".design"),
  about = $("about") as HTMLDialogElement,
  screen = $("home-screen");
let viewer: Promise<typeof import("./viewer")> | undefined;

function picker() {
  document.body.classList.add("picking");
  document.body.classList.remove("exploring");
  $("designs").hidden = false;
  screen.hidden = $("ui").hidden = true;
  $("brand").hidden = false;
  $("signature").textContent = tr("brand");
  $("info").setAttribute("aria-label", tr("about"));
  $("info").querySelector("span")!.textContent = tr("info");
  about.querySelector("button")!.setAttribute("aria-label", tr("close"));
  for (const card of cards)
    card.querySelector("img")!.alt = tr(card.id as Key);
  $("tools").replaceChildren();
  languages(picker);
}

// Stands in until the viewer has arrived and draws the same screen itself.
function wait(actions = loading) {
  $("brand").hidden = true;
  screen.hidden = false;
  screen.innerHTML = band(actions());
  document
    .getElementById("retry")
    ?.addEventListener("click", () => location.reload());
  languages(() => wait(actions));
}

async function select(design: Design) {
  document.body.classList.remove("picking");
  $("designs").hidden = true;
  if (!viewer) wait();
  try {
    (await (viewer ??= import("./viewer"))).open(design, picker);
  } catch (e) {
    console.error(e);
    wait(
      () =>
        `<p class="error" role="alert">${tr("offline")}</p><button id="retry" class="primary">${tr("retry")}</button>`,
    );
  }
}

for (const card of cards) card.onclick = () => select(card.id as Design);
$("info").onclick = () => about.showModal();
about.onclick = (e) => {
  if (e.target === about) about.close();
};
// The disclaimer wraps differently per screen and language. Everything else
// that sits at the bottom of the screen stays above its real height.
new ResizeObserver(() =>
  document.documentElement.style.setProperty(
    "--legal",
    $("legal").offsetHeight + "px",
  ),
).observe($("legal"));
picker();
// Download the viewer in the background, well after this screen has painted.
addEventListener("load", () =>
  setTimeout(() => {
    const link = document.querySelector<HTMLTemplateElement>("#viewer-code");
    if (link) document.head.append(link.content);
  }, 1000),
);
