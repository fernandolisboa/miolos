export const drawnText = (element: Element): string | null | undefined =>
  element.querySelector("[data-text]")?.getAttribute("data-text");
