# almaa011.github.io

Source of my portfolio site, built with [Astro](https://astro.build).

- `src/pages/index.astro`: home page text
- `src/pages/solar-car.astro`: solar car page
- `src/assets/solar`: resized photos with metadata removed
- `src/assets/pcb`: board views and schematics
- `src/components`: board drawing (stand-in until the real layers are added)
- `src/styles/global.css`: design

```
npm ci
npm run dev
```

Merging to `main` publishes the site through GitHub Actions. To let search engines list it, set `launched` to `true` in `src/layouts/Base.astro`.
