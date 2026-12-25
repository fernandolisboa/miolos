export const FLICKS = Array.from({ length: 8 }, (_, index) => {
  const degrees = index * 45 + 22.5;
  const radians = (degrees * Math.PI) / 180;
  return {
    degrees,
    left: Math.round(50 + Math.cos(radians) * 62),
    top: Math.round(50 + Math.sin(radians) * 62),
  };
});

export const DUST = [165, 185, 355, 15];
