import type { Plugin } from "vite";

// The file name of the 3D viewer changes with every build. Leave a link to it
// in a template, which main.ts activates once the selection screen has loaded.
const preloadViewer: Plugin = {
  name: "preload-viewer",
  transformIndexHtml: {
    order: "post",
    handler(html, { bundle }) {
      const viewer = Object.values(bundle ?? {}).find((f) => f.name === "viewer");
      return viewer && html.replace(
        "</head>",
        `  <template id="viewer-code"><link rel="modulepreload" crossorigin href="/nea-toumba/${viewer.fileName}"></template>\n</head>`,
      );
    },
  },
};

export default {
  // GitHub Pages serves this repository from a sub-folder of the user site.
  base: "/nea-toumba/",
  build: { chunkSizeWarningLimit: 1800 },
  plugins: [preloadViewer],
};
