import { safely } from "@miolos/play/safely";

import { openStorage } from "./storage";

export function readStored<T>(
  key: string,
  schema: { safeParse: (value: unknown) => { data?: T } },
): T | undefined {
  return safely(() => {
    const raw = openStorage().getItem(key);
    return raw === null ? undefined : schema.safeParse(JSON.parse(raw)).data;
  }, undefined);
}

export function removeStored(key: string): void {
  safely(() => {
    openStorage().removeItem(key);
  }, undefined);
}

export function writeStored(key: string, value: unknown): void {
  safely(() => {
    const json = JSON.stringify(value);
    if (openStorage().getItem(key) !== json) {
      openStorage().setItem(key, json);
    }
  }, undefined);
}
