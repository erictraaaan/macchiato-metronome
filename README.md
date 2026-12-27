# macchiato metronome

A clean, minimal metronome built with **Vite**, **React**, **TypeScript**, and the **React Compiler**, styled with the [Catppuccin Macchiato](https://catppuccin.com/palette) palette.

**[Live Demo →](https://erictraaaan.github.io/macchiato-metronome/)**

## Features

- **Start / Stop** with a sample-accurate Web Audio API lookahead scheduler
- **5 synthesized sounds** — Wood, Tick, Sine, Rim, and Beep (zero external audio files)
- **BPM control** (30–280 BPM) with slider, stepper buttons (`Shift` for ±5), click-to-edit readout, and tap tempo
- **Rhythmic patterns** — 4/4, 3/4, 2/4, 5/4, 6/8, 7/8, Tresillo, Son 3–2, and Bossa, plus click-to-cycle step accents (accent → normal → soft → rest)
- **Subdivisions** — Quarter, eighth, triplet, and sixteenth note clicks on meter presets
- **Keyboard shortcuts** — `Space` (play/stop), `T` (tap tempo), `↑`/`↓` (tempo), `M` (mute)
- **Minimal dependencies** — only `react` and `react-dom` at runtime
- **Persistent preferences** saved locally in `localStorage`

## Development

```bash
npm install
npm run dev
```

## Build & Lint

```bash
npm run lint
npm run build
```

## Deployment

Deployed automatically to **GitHub Pages** on push to `main` via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).
