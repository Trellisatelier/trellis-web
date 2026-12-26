# Trellis website

[trellisatelier.com](https://trellisatelier.com/) is a static GitHub Pages site for [Trellis for Mac](https://github.com/Trellisatelier/trellis). Open `index.html` in a browser or run `python3 -m http.server 8080 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:8080/). No build or model account is required.

## What the site shows

- The interactive workflow uses prepared examples in the browser. The editor keeps one custom example in memory until reload. The demo makes no model calls, writes no project files, and cannot pair with a Mac.
- The product tour and Research demo use the same sample attendance study. Weave and List share the selected workflow and approval state. The device section shows the Mac’s real device map with example connections. Browser pairing is available to Mac users. The native iPhone and iPad companion requires a separate test build.
- The installation section links to the signed Mac disk image and the Homebrew tap. The copy button copies only the install command. The source build instructions live in the [developer guide](https://github.com/Trellisatelier/trellis/blob/main/docs/building.md).

## Updating a release

1. Confirm the latest stable [GitHub release](https://github.com/Trellisatelier/trellis/releases/latest) and [Homebrew cask](https://github.com/Trellisatelier/homebrew-trellis/blob/main/Casks/trellis.rb) agree. The current page targets **0.2.5** for Apple silicon on macOS 14 or later.
2. Update the release badge, both versioned DMG links and the visible download label in `index.html`. Keep historical feature introductions accurate and update this checklist’s version. Confirm the installer URLs and copyable command match the release.
3. Check the app’s [device guide](https://github.com/Trellisatelier/trellis/blob/main/docs/devices.md) before changing pairing instructions or companion availability. Refresh the six tour images with [the capture script](https://github.com/Trellisatelier/trellis/blob/main/test/tour.ts) using the packaged app. Keep the Research example, tour text, and screenshots in sync. Set the version query on each chapter image and the initial preview to the first ten characters of its SHA-256 digest. Use example data for screenshots and exclude QR codes, pairing links, account details, and addresses.
4. Check desktop and mobile layouts, both themes, reduced motion, demo approvals, the custom editor, screenshot navigation, FAQ links, and the install command. Test the site at the domain root and under a subdirectory.

GitHub Pages publishes the root of `main` in `Trellisatelier/trellis-web`. When changing `style.css` or `site.js`, update its `?v=` value in `index.html` to the first ten characters of its SHA-256 digest so returning visitors get the matching file. Keep `CNAME`, `.nojekyll`, and relative asset URLs intact. Verify the public page after deployment.

## Source and credits

- `index.html` contains the tour, features, devices, install guide, and FAQ.
- `site.js` handles the workflow examples and editor, approval demo, screenshot controls, and canvas animation. The layout, opening weave, and animated knot adapt the MIT-licensed Trellis app’s `src/ui/layout.ts`, `src/ui/Opening.tsx`, and `src/ui/Logo.tsx`.
- `style.css` uses the app’s Linen and Loom palettes. The pause control and system reduced-motion preference cover the animated marks, diagram, background, and section entrances.
- `assets/` contains the project logo, six tour screenshots, a device map, and Schibsted Grotesk with its SIL Open Font License.
