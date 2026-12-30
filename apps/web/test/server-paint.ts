import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";

export function serverPaint(node: ReactElement): HTMLElement {
  const container = document.createElement("div");
  container.innerHTML = renderToString(node);
  return container;
}
