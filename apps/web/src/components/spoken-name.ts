// see ADR-0202
export function spokenName(
  words: readonly (string | undefined)[],
  sentence: string,
): string {
  return `${words.filter((word) => word?.trim()).join(" ")}, ${sentence}`;
}
