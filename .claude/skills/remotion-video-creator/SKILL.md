---
name: remotion-video-creator
description: Create programmatic 2D/3D motion graphics, animated explainer videos, and kinetic typography using Remotion, React, and Three.js.
---

# Remotion Video Creator Skill & Style Rulebook

Use this skill whenever creating, modifying, or rendering videos using Remotion and React/Three.js.

## 1. Core Principles
- **Frame-Accurate Animations**: Always derive all visual states deterministically from `useCurrentFrame()` and `useVideoConfig()`. Never use non-deterministic `Date.now()`, `setInterval`, or CSS keyframe animations.
- **Physics-Based Transitions**: Prefer `spring()` from Remotion with tuned damping and stiffness over linear interpolation for natural bounce and responsiveness.
- **Layers & Compositions**: Break animations into modular components (`Background`, `Scene`, `Camera`, `Typography`, `Overlays`).
- **Resolution & Frame Rate**: Default to 1920x1080 (16:9) at 30 fps (or 60 fps for ultra-smooth motion graphics).

## 2. Motion Design & Animation Rules
- **Kinetic Typography**: Stagger word/character entrances by 3–6 frames. Use `spring()` combined with `interpolate(springVal, [0, 1], [offsetY, 0])`.
- **Camera Work**:
  - Subtle constant zoom (dolly): `interpolate(frame, [0, duration], [1.0, 1.05])`.
  - Parallax: Foreground elements move faster than background layers.
- **Visual Aesthetic**:
  - Dark mode with neon glowing radial accents (`#38bdf8`, `#a855f7`, `#ec4899`).
  - Subtle perspective tech grids with gradient masks.
  - Glassmorphic card overlays with backdrop blur and soft glowing borders.

## 3. Workflow Commands
- **Preview Studio**: `npm run dev` or `npx remotion preview` (starts interactive timeline player on `localhost:3000`).
- **Render Video**: `npx remotion render <CompositionId> <output.mp4>`.
- **GPU Acceleration**: Remotion automatically utilizes local GPU hardware acceleration.
