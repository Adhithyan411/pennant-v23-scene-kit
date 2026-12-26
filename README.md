# Pennant XXIII · Scene Kit

**From code to cinematic worlds.** A ShaderLab Three.js study in building detailed medieval environments with reusable JavaScript modules, rather than painting a static backdrop.

This public companion to Pennant V23 includes the environment and visual-rendering components from the project and a standalone, silent landscape demo. The complete private film, narration, reference footage, combat sequence, and third-party media are not part of this release.

## What is inside

- Procedural fortress: towers, masonry, battlements and weathered stone.
- Alpine terrain and instanced foliage with a wind animation.
- Depth-aware cinematic postprocessing.
- Reusable rig-aware hosiery and footwear geometry modules (bring your own compatible armature).
- A small camera demo that brings the environment modules together.

## Run locally

Requires Node.js, npm, Python 3 and a WebGL-capable browser.

```sh
npm install
npm run check
npm start
```

Open http://localhost:8080 in your browser. The smoke check constructs the landscape and fortress; the demo renders the scene in real time.

## Architecture

- `src/alpine.js` — procedural landscape and animated vegetation.
- `src/fortress.js` — instanced masonry and architectural detail.
- `src/optics.js` — depth-based optical effects.
- `src/tailoring.js`, `src/footwear.js` — costume surface helpers.
- `world.js`, `demo.js` — standalone scene assembly and camera playback.

The scene kit uses Three.js r178, the same revision as the V23 production. Pennant V23 is a ShaderLab project by **Adhithyan S**. Original project code is covered by the root MIT license. The separate [third-party notices](third-party-licenses/) acknowledge upstream avatar and Rocketbox assets used in the production workflow; no model binaries or recorded media are bundled here.

Built by **Adhithyan S · ShaderLab**.
