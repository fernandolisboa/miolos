import { withoutComments } from "./ts-source";

const IO =
  /\bfetch\s*\(|\bsendBeacon\b|\b(?:EventSource|WebSocket|XMLHttpRequest)\b|\bserviceWorker\b|\b(?:localStorage|sessionStorage|indexedDB)\b|\bdocument\.cookie\b|["']use server["']|\bcaches\.|\bcookieStore\b|\bnavigator\.storage\b/;
const PORT_IO =
  /\.http\b|\.storage\b(?!\.onExternalChange)|\{[^{}]*\b(?:http|storage)\b[^{}]*\}\s*=\s*platform\(\)|\bhttp\.send\b|\bstorage\.open\b/;
export const SETTINGS_STORE = "packages/play/src/settings/settings.ts";
export const MINESWEEPER_STORE =
  "packages/play/src/free-play/minesweeper-store.ts";
export const STORES = [SETTINGS_STORE, MINESWEEPER_STORE];

export function sourceDoesIo(module: string, source: string): boolean {
  const code = withoutComments(source);
  const checked = STORES.includes(module)
    ? code.replaceAll(/\.storage\b/g, "")
    : code;
  return IO.test(checked) || PORT_IO.test(checked);
}
