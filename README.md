# almaa011.github.io

Source of my portfolio site, built with [Astro](https://astro.build).

- `src/pages/index.astro`: home page text
- `src/pages/solar-car.astro`: solar car page
- `src/pages/photos.astro`: photos in a random order; add files to `src/assets/photos` to include more
- `src/assets/solar`: resized photos with metadata removed
- `src/assets/pcb`: board views and schematics
- `src/pages/power-supply.astro`: power supply page
- `src/pages/scale.astro`: digital scale page
- `src/assets/scale`: scale photos and board views
- `src/components/Board.astro`: the board that opens layer by layer
- `src/styles/global.css`: design

```
npm ci
npm run dev
```

Merging to `main` publishes the site through GitHub Actions. To let search engines list it, set `launched` to `true` in `src/layouts/Base.astro`.
