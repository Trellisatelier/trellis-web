# Trellis website

Open `index.html` in a modern browser. No local server, model account, or build step is required.

The interactive workflow is a browser simulation. The examples use prepared text, and the custom workflow editor keeps one example in memory until the page reloads. It does not call providers or write project files.

- `index.html` contains the website, setup guide, and screenshot tour.
- `site.js` includes the examples, editor, step inspection, approval demo, screenshot controls, and a canvas animation that weaves the logo into a lattice. The layout, opening weave, and animated knot are adapted from the MIT-licensed [Trellis app](https://github.com/Trellisatelier/trellis) in `src/ui/layout.ts`, `src/ui/Opening.tsx`, and `src/ui/Logo.tsx`.
- `style.css` uses the app's Linen and Loom palettes, a responsive workflow diagram, and scroll animations. The pause control and system reduced-motion preference cover both animated brand marks, the diagram, the background, and section entrances.
- `assets/` contains the project logo, five illustrative app screenshots, and Schibsted Grotesk with its SIL Open Font License.

The GitHub Pages source is the root of the main branch of Trellisatelier/trellis-web. Preserve `CNAME` for trellisatelier.com and `.nojekyll` for static hosting. Check both the root and project-path layouts if changing URLs.
