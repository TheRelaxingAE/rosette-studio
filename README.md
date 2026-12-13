# Rosette Studio

**Design engraved patterns in your browser and export them as SVG or PNG.** The fine-line rosettes you see on banknotes and watch dials, made with a few sliders. Plain HTML, CSS, and JavaScript. No framework, no build step, no dependencies.

[**Open Rosette Studio →**](https://therelaxingae.github.io/rosette-studio/)

![Rosette Studio showing the Bloom preset in gold, with the preset grid and shape sliders](previews/desktop.png)

## What you can do

- **Start from a preset.** Eight starting points, from a simple five-petal rosette to banknote borders, watch dials, and spirals. Switching presets folds the current pattern into a ring and opens the next one.
- **Shape every line.** Sliders for petals, layers, depth, twist, taper, ripple, line width, and opacity. The preview updates as you drag.
- **Pick your colors.** Five line colors or any custom color, an optional second color for alternating layers, and a night, paper, or transparent background.
- **Export it.** Download a clean SVG for print and design tools, a 2048 × 2048 PNG, or copy the SVG code straight into your project.
- **Share it.** The whole pattern is saved in the page link, so a copied link reopens exactly what you made.
- **Let it move.** Preview your pattern still, breathing, or slowly spinning.
- **Feeling stuck?** Press **R**, or choose **Randomize**, for a new pattern.

## How it works

Each layer is one closed line called a rose curve. As the line goes around the circle, its distance from the center swings in and out once per petal:

```
radius(angle) = size × (base + depth × cos(petals × angle + offset))
```

Each layer gets a slightly different offset, so the lines weave between each other. The other sliders build on that:

| Slider | What it changes |
| --- | --- |
| **Petals** | How many times each line swings in and out |
| **Layers** | How many lines are drawn |
| **Depth** | How far each line swings |
| **Twist** | Rotates each layer a bit more than the last, so the pattern spirals |
| **Taper** | Shrinks each layer a bit more than the last, so the pattern gains depth |
| **Ripple** | Adds a second, faster wave on top of the first |
| **Ripple freq** | How much faster that second wave is |

The pattern is drawn as SVG paths, so exports stay sharp at any size.

## Run it locally

1. Download or clone this repository.
2. Open `index.html` in your browser.

To put it online, serve the folder from any static host, such as GitHub Pages, Netlify, or Cloudflare Pages.

## Project structure

```
index.html    Page layout
style.css     Styles, including the custom sliders
app.js        Pattern math, controls, export, and share links
fonts.css     Font setup
fonts/        Geist and Geist Mono, self-hosted
previews/     README screenshot
```

## Related

Rosette Studio grew out of the engraved emblem in [Rosette](https://github.com/TheRelaxingAE/rosette), a storefront template for selling digital products.

## License

The code is released under the [MIT License](LICENSE). Patterns you make with Rosette Studio are yours to use however you like. The Geist fonts are included under the [SIL Open Font License](fonts/geist-OFL.txt).
