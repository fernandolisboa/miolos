export const track = (index: number): number =>
  index + 1 + (index >= 3 ? 1 : 0) + (index >= 6 ? 1 : 0);
