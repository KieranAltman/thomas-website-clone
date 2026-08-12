import assert from "node:assert/strict";
import { classifyPixel, coreAlphaForTier, matchesOpaqueBackground } from "../src/pixel-color.js";

assert.equal(
  matchesOpaqueBackground(0, 0, 0, { r: 0, g: 0, b: 0, a: 0 }),
  false,
  "transparent black corner must not classify opaque black outlines as background",
);

const black = classifyPixel(0, 0, 0, false);
assert.deepEqual(
  [black.r, black.g, black.b],
  [0, 0, 0],
  `black outline was remapped to rgb(${black.r}, ${black.g}, ${black.b})`,
);
assert.ok(
  coreAlphaForTier(black.tier) >= 0.95,
  `black outline core alpha was ${coreAlphaForTier(black.tier)}`,
);

const shirtRed = classifyPixel(244, 48, 57, false);
assert.ok(shirtRed.r >= 240 && shirtRed.g <= 55 && shirtRed.b <= 65, "shirt red lost its source saturation");
assert.ok(coreAlphaForTier(shirtRed.tier) >= 0.95, "shirt color core is too transparent");

console.log("Avatar particle colors preserve source black, saturation, and opacity.");
