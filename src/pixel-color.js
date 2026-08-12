export function classifyPixel(r, g, b, isBackground) {
  const brightness = (r + g + b) / 3;

  if (isBackground) {
    return {
      r: Math.min(255, Math.round(1.15 * r)),
      g: Math.min(255, Math.round(1.15 * g)),
      b: Math.min(255, Math.round(1.15 * b)),
      tier: 3,
    };
  }

  if (brightness < 60) {
    return { r, g, b, tier: 0 };
  }

  if (brightness > 170) return { r, g, b, tier: 2 };

  return { r, g, b, tier: 1 };
}

export function coreAlphaForTier(tier) {
  if (tier !== 3) return 1;
  return 0.45;
}

export function matchesOpaqueBackground(r, g, b, background) {
  if (background.a < 80) return false;
  return Math.abs(r - background.r) + Math.abs(g - background.g) + Math.abs(b - background.b) < 90;
}
