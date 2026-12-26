# almaa011.github.io

Source of my portfolio site, built with [Astro](https://astro.build).

- `src/pages/index.astro`: home page text
- `src/components`: board and solar car drawings (stand-ins until photos are added)
- `src/styles/global.css`: design

```
npm ci
npm run dev
```

Merging to `main` publishes the site through GitHub Actions. To let search engines list it, set `launched` to `true` in `src/layouts/Base.astro`.
