# For Your Day

A static React and Vite birthday countdown. The bouquet uses a procedurally sampled 3D scene with pixel-resolution shading and depth buffering on canvas. The scene uses curved lily petals, spiral roses, folded paper, a ribbon and a moving butterfly. The galaxy uses procedural noise and depth layers. No audio is used.

## Run locally

Run `npm install`, then `npm run dev`. For a production build, run `npm run build` and `npm run preview`.

## GitHub Pages

Push this project to a GitHub repository on the `main` branch. In Settings → Pages, select GitHub Actions as the source. The included workflow builds and publishes the site on each push to main. The deployment URL appears in the workflow's deployment output.

The target is `2026-12-28T18:30:00Z`, corresponding to 29 December 2026 at midnight IST. The page attempts one clock synchronization and falls back to the device clock if unavailable. The reveal is rendered immediately after the target. Edit the reveal section in `src/App.jsx` when the birthday experience is ready.
