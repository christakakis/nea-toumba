# Νέα Τούμπα 3D | Η Φωλιά του Δικέφαλου Αετού

[![Η Νέα Τούμπα τη νύχτα, πρόταση Σεπτεμβρίου 2026](art/december-1920.webp)](https://christakakis.github.io/nea-toumba/)

Διαδραστική τρισδιάστατη περιήγηση 360° στο νέο γήπεδο του ΠΑΟΚ, απευθείας στον browser, σε κινητό ή υπολογιστή, στα ελληνικά και τα αγγλικά.

**[Ανοίξτε την περιήγηση / Open the live experience](https://christakakis.github.io/nea-toumba/)**

> Ανεξάρτητη, ανεπίσημη δημιουργία, χωρίς σύνδεση με την ΠΑΕ ΠΑΟΚ. Τα αρχιτεκτονικά σχέδια και οι σχετικές απεικονίσεις ανήκουν στους αντίστοιχους δημιουργούς και δικαιούχους τους.
>
> An independent, unofficial project not affiliated with PAOK FC. Architectural designs and related visualizations belong to their respective creators and rights holders.

# New Toumba Stadium 3D

An interactive 3D visualization of the proposed new Toumba Stadium in Thessaloniki, Greece. This is a personal project by [Panagiotis Christakakis](https://christakakis.github.io/), based on the PAOK FC presentations of September and December 2026.

## Two versions of the stadium

| September 2026 | December 2026 |
|---|---|
| ![September 2026 at night](art/september-960.webp) | ![December 2026 at night](art/december-960.webp) |
| A folded black and white shell that joins roof and facade, with concealed orange lighting at night | A light facade of vertical fins with a golden double-headed eagle, under a black and white roof with solar panels |

Both versions share the same interior, pitch and surroundings.

## Features

- A cinematic home screen: a live camera tour of ten shots for each version
- Three ways to move: Walk, 360 and Drone
- Nine locations, from the main entrance and the pitch to the upper tier and the roof
- Day, Night and Pyroshow lighting
- Low, Medium and High graphics
- Greek and English, on desktop, tablet and phone

| Home screen | Inside, by day | Pyroshow |
|---|---|---|
| ![Home screen](docs/home-day.webp) | ![The view from the upper tier by day](docs/interior-day.webp) | ![Pyroshow from pitch level](docs/pyroshow.webp) |

## Controls

| | Keyboard and mouse | Touch |
|---|---|---|
| **Walk** | W A S D to move, Shift to run, drag to look. Click to lock the mouse, Esc to release it | Drag on the left half to move, further out to run. Drag on the right half to look |
| **360** | Drag to rotate, scroll to zoom, right-drag to pan | One finger to rotate, pinch to zoom, two fingers to pan |
| **Drone** | W A S D to move, E and Q to rise and descend, Shift for speed, scroll to change speed | As in Walk, with rise and descend buttons on the right |

Keys **1** to **9** jump to a location and **H** hides the interface. On the home screen, **←** and **→** change the shot, **Space** pauses the tour and **C** opens cinema mode.

## Technology

[Three.js](https://threejs.org/) (WebGL 2), TypeScript and [Vite](https://vite.dev/). There is no framework, backend, tracking or cookie. Language, lighting and graphics choices stay in the visitor's browser.

The geometry is generated in code. There are no model files to download.

| Path | Contents |
|---|---|
| `index.html`, `style.css` | Page, metadata, selection screen, all styles |
| `src/main.ts` | Selection screen. Loads the viewer when it is needed |
| `src/viewer.ts` | Interface, camera and render loop of the 3D experience |
| `src/september.ts`, `src/exterior.ts`, `src/roof.ts` | The two exteriors |
| `src/bowl.ts`, `src/gate4.ts`, `src/west.ts`, … | Shared interior and surroundings |
| `art/`, `fonts/` | Images and fonts that the build processes |
| `public/` | Files copied to the site as they are: icons, social image, sitemap, licence texts |
| `tools/` | Geometry checks, run by `npm run check` |
| `.github/workflows/deploy.yml` | Checks, builds and publishes on every push to `main` |

## Run locally

Node.js 22.12 or later is required.

```sh
npm ci
npm run dev
```

Open the address that Vite prints, including `/nea-toumba/`.

To check and build the production version into `dist/`, then view it:

```sh
npm run check
npm run build
npm run preview
```

## Deployment

A push to `main` publishes the site through GitHub Actions. In the repository, **Settings → Pages → Source** must be set to **GitHub Actions**. First publication, Search Console, social previews and rollback are described in [docs/PUBLISHING.md](docs/PUBLISHING.md).

## Disclaimer

- **Not 100% accurate.** The model is a personal interpretation of the publicly presented material. Dimensions, details, materials and surroundings may differ from the actual design.
- **Not the work of the project's designers.** It does not reflect or represent the work of the companies that designed the stadium, and it should not be used to judge that work.
- **Unofficial.** This project is not affiliated with, endorsed by or approved by PAOK FC or any company involved in the stadium project.
- **Not for construction or planning.** It must not be used for technical, engineering or capacity purposes.

The PAOK name, crest and related marks belong to their respective owners and appear here only to depict the proposed stadium.

## Use

For personal, non-commercial use only. Commercial use is not permitted. No open-source licence is granted for this project.

This applies to the original work in this repository. Three.js, the Sofia Sans font, the PAOK marks and the architectural designs belong to others and keep their own terms. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
