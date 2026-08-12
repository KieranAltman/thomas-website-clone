# Thomas Clement root-page clone

A dependency-free, source-matched recreation of the public root page at `https://www.thomasclementllc.xyz/`.

## Run

```sh
npm run dev
```

Open `http://127.0.0.1:4173`.

## Structure

- `src/avatar-field.js` — Canvas2D avatar particle renderer and pointer/touch interactions
- `src/app.js` — drawer interaction wiring
- `styles.css` — page, title, social links, and drawer layout
- `public/` — image and favicon assets

The production renderer intentionally retains the source's `Math.random` behavior. Independent runs therefore share the same composition and motion model but not identical particle micro-positions.
