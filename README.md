# Trellis website

A static project site for [Trellis](https://github.com/Trellisatelier/trellis). Open `index.html` directly in a modern browser. No build, package installation, account, or local server is needed.

## Editing

- `index.html` contains the page text, links, feature descriptions, and tour chapters.
- `style.css` handles typography, responsive layouts, and motion preferences.
- `site.js` draws the landscape, positions the workflow controls, and manages the screenshot viewer, mobile menu, and copy button.
- `assets/` holds the project mark, the five illustrative screenshots from the app's docs, and Schibsted Grotesk with its SIL Open Font License.

When the app changes, compare the platform, version, prerequisites, and build commands with the upstream README and package.json. Keep screenshot filenames in sync with the tour buttons.

## Hosting

The site uses relative asset URLs so it can run under the GitHub Pages project path `/trellis-web/`. To publish after review, use the root of the main branch of Trellisatelier/trellis-web. No external scripts, API keys, or analytics are required.
