# FirstRun Cinematic Frontend

Standalone WebGL & scroll experience for FirstRun Studio built with React, Three.js custom GLSL shaders, Framer Motion, Lenis smooth scrolling, and procedural Web Audio synthesis.

## Features

- **CAD Wireframe Preloader** (`src/components/BlueprintPreloader.jsx`): Animated SVG architectural construction guides & scramble decoder.
- **Two-Pass GLSL Chromatic Dispersion Prism** (`src/gl/AlcheScene.jsx`): Renders an FBM caustic & grid backplate, monumental display typography, and 5 orbital curved 3D showcase panels into an offscreen `WebGLRenderTarget`, refracting RGB wavelengths cleanly through a beveled hollow Delta prism with live `roughness`, `noiseScale`, and quaternion trackball controls.
- **Studio Routing**: Automatically targets same-origin `/studio` when served from Express/Zerops, or `VITE_STUDIO_URL` (`http://localhost:5173/studio` default on Vite dev port `5174`).

## Local Development

```sh
npm install
npm run dev
```
