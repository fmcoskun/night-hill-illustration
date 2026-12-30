# Night Hill Illustration

An animated hillside that follows the time of day, drawn entirely with SVG, CSS and vanilla JavaScript. Open it at night and you get moonlight and fireflies; open it at noon and the sheep are grazing under a hot-air balloon.

**Live demo: https://fmcoskun.github.io/night-hill-illustration/**

![A full day passing over the hill: dawn, noon, sunset and night](docs/preview.gif)

## What you can do

- **Drag the time slider** to move through dawn, day, dusk and night. "Şimdi" (Now) goes back to following your computer's clock.
- **Click the windows or the lantern** to switch each light on or off. They come on by themselves in the evening.
- **Click the windmill** to spin it faster. It slows back down on its own.
- **Click the pond** to send out ripples.
- **Click the sky** to launch a hot-air balloon by day or a shooting star by night.
- **Use the corner buttons** to pause the scene or go fullscreen.

The interface is in Turkish.

## How it works

- Colours are CSS variables, blended in JavaScript between four palettes: night, dawn, day and dusk.
- The sun and moon move across the sky, and the shadows and the glint on the pond follow them.
- Stars and shooting stars are drawn on a canvas; everything on the hill is inline SVG.
- If your system asks for reduced motion, the scene starts paused.

## Run it locally

There is nothing to install or build. Download the repository and open `index.html` in a browser. It works offline.

| File | What it holds |
| --- | --- |
| `index.html` | The SVG drawing and the controls |
| `style.css` | Layout, layers and looping animations |
| `script.js` | Day cycle, sky and interactions |
