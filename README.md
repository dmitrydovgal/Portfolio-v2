# Portfolio v2

Portfolio of Dmitry Dovgal, product and visual designer. Plain HTML, CSS and JavaScript with GSAP, Lenis, Three.js and Matter.js.

Live: https://dmitrydovgal.github.io/Portfolio-v2/

- `public/` is the website. Every push to `main` publishes it.
- `public/media/showreel/` holds the showreel: `showreel.mp4` (1080p), `showreel-720.mp4` (phones) and `loop.mp4` (the preview in the button). The chapter times of the player are at the top of `public/reel.js`.
- `node server.mjs` runs it at http://localhost:4321
- `node tools/cases.mjs` writes the case pages again (all but Vitworker) after a change in their texts. Shared scroll scenes are in `public/gallery.js`, the scenes made only for Aurelia, Ledger and FreeBlock in `public/signature.js`.
- `public/freeblock-film.js` is the 3D stage of the FreeBlock site, built from a checkout of `freeblock-redesign` with its packages installed: `FREEBLOCK=<checkout> <checkout>/node_modules/.bin/vite build -c tools/freeblock-film/vite.config.mjs`
