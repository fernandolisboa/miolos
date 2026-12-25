const PITCH = 7.5;

export const TONE_GRID_SIDE = 21;

export const TONE_GRID = (
  ["r", "y", "g", "b", "r", "y", "g", "b", "r"] as const
).map((tone, at) => ({
  tone,
  x: (at % 3) * PITCH,
  y: Math.floor(at / 3) * PITCH,
  width: 6,
  height: 6,
  rx: 1,
}));
