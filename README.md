# ✦ GestureParticles

> **Real-time 3D particle system controlled by hand gestures via webcam.**  
> Built with Three.js + MediaPipe Hands. No backend required — runs fully in the browser.

![GestureParticles Demo](https://img.shields.io/badge/Three.js-r128-black?style=flat-square&logo=three.js)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Hands-blue?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)
![Status](https://img.shields.io/badge/Status-Active-brightgreen?style=flat-square)

---

## 🎥 Demo

Open `index.html` in any modern browser — no build step needed.

---

## ✨ Features

- **6,000+ GPU-rendered particles** using Three.js custom shaders (additive blending, glow)
- **7 particle shape templates** — morphs smoothly between them
- **Real-time hand gesture recognition** via MediaPipe Hands (webcam)
- **Mouse/keyboard fallback** — fully usable without camera
- **Background starfield**, fog, smooth camera orbit
- **Live FPS counter** + particle stats HUD

---

## 🌀 Shape Templates

| Shape | Description |
|-------|-------------|
| 🌐 **Sphere** | Fibonacci spiral point distribution on a sphere |
| 💖 **Heart** | Parametric 3D heart with layered depth |
| 🌸 **Flower** | 6-petal rose curve in 3D |
| 🪐 **Saturn** | Planet body + multi-banded rings |
| 🎆 **Fireworks** | 8 random burst clusters |
| 🧬 **DNA** | Double helix with base pair rungs |
| 🌌 **Galaxy** | 3-arm logarithmic spiral |

---

## 🤌 Hand Gestures

| Gesture | Action |
|---------|--------|
| ✋ **Open Palm** | Expand particles (spread scales with palm openness) |
| ✊ **Fist** | Implode all particles toward center |
| ☝️ **Point (index)** | Attract particles to fingertip position |
| ✌️ **Peace / V** | Cycle color palette |
| 🤏 **Pinch** | Advance to next shape |
| 🤟 **Three fingers** | Trigger fireworks explosion |
| 👍 **Thumb Up** | Reset particle scale |

---

## ⌨️ Keyboard Controls

| Key | Action |
|-----|--------|
| `1` – `7` | Switch to shape 1–7 |
| `Space` | Explode particles |
| `C` | Cycle colors |
| `R` | Reset current shape |
| `I` | Implode |

## 🖱️ Mouse Controls

| Input | Action |
|-------|--------|
| **Move** | Orbit camera |
| **Drag** | Manual camera rotation |
| **Scroll** | Zoom in/out |
| **Click** | Attract particles to cursor |

---

## 🗂️ Project Structure

```
gesture-particles/
├── index.html          # Entry point + UI layout
├── src/
│   ├── main.js         # Three.js scene, renderer, animation loop
│   ├── particles.js    # Particle system engine (physics, morphing, shaders)
│   ├── shapes.js       # Shape template generators + color palettes
│   └── gestures.js     # MediaPipe hands + gesture classification
└── README.md
```

---

## 🚀 Getting Started

### Option 1 — Open directly
```bash
# Just open in browser (Chrome recommended for camera access)
open index.html
```

### Option 2 — Local server (recommended for camera API)
```bash
# Using Python
python -m http.server 8080

# Using Node.js
npx serve .

# Then open http://localhost:8080
```

> ⚠️ **Camera access requires HTTPS or localhost.** Use a local server if opening via `file://` breaks camera permissions.

---

## 🧠 How It Works

### Particle Physics
Each particle has:
- A **target position** (defined by the current shape template)
- A **velocity** that lerps toward the target with spring-damping
- **Additive attraction** from hand/mouse points
- **Turbulence** (sine-wave noise) for organic movement

### Morphing
When switching shapes, new target positions are computed from the shape generator and `morphProgress` resets to `0`, causing all particles to spring to their new destinations.

### Gesture Recognition
MediaPipe Hands returns 21 3D landmarks per hand. Gesture classification uses:
- **Finger extension** — tip y-position vs PIP joint y-position
- **Pinch distance** — Euclidean distance between thumb and index tips
- **Palm spread** — thumb-to-pinky distance for expansion scaling

### Rendering
Custom GLSL shaders:
- `vertexShader`: Sets `gl_PointSize` based on depth + particle velocity
- `fragmentShader`: Draws soft circular glow with `discard` for anti-aliasing, additive blending for light accumulation

---

## 🛠️ Tech Stack

- [Three.js r128](https://threejs.org/) — WebGL 3D rendering
- [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) — ML hand landmark detection
- Vanilla JS / HTML5 — zero build tools
- Custom GLSL shaders — particle rendering

---

## 📈 Performance Notes

- Targets **60 FPS** at 6,000 particles on modern hardware
- Reduce `count` in `main.js` to `3000` for lower-end devices
- Particle count is configurable in the `ParticleSystem` constructor

---

## 🔧 Customization

### Add a new shape
In `src/shapes.js`, add a new key to `ShapeTemplates`:
```js
ShapeTemplates.myShape = (count) => {
  const positions = [];
  for (let i = 0; i < count; i++) {
    positions.push({ x: ..., y: ..., z: ... });
  }
  return positions;
};

ShapeColors.myShape = [[r, g, b], [r, g, b]];
```
Then add a button in `index.html` and `shapeNames` array in `main.js`.

### Change particle count
```js
// In main.js
const ps = new window.ParticleSystem(scene, 10000); // increase or decrease
```

---

## 📄 License

MIT © 2025 — Free to use, modify, and distribute.

---

## 🙏 Credits

- MediaPipe team at Google for the hand landmark model
- Three.js community for the rendering library
- Inspired by creative coding experiments on [Shadertoy](https://shadertoy.com) and [Codepen](https://codepen.io)
