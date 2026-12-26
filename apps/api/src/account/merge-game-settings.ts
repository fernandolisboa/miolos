import {
  gameSettingsPayloadSchema,
  type GameSettingsPayload,
} from "@miolos/core";

type Setting = boolean | number | string | SettingGroup;
interface SettingGroup {
  readonly [key: string]: Setting;
}

function mergeGroups(stored: SettingGroup, incoming: SettingGroup) {
  const merged = new Map(Object.entries(stored));
  for (const [key, value] of Object.entries(incoming)) {
    const kept = merged.get(key);
    merged.set(
      key,
      typeof kept === "object" && typeof value === "object"
        ? mergeGroups(kept, value)
        : value,
    );
  }
  return Object.fromEntries(merged);
}

export function mergeGameSettings(
  stored: unknown,
  incoming: GameSettingsPayload,
): GameSettingsPayload {
  const known = gameSettingsPayloadSchema.safeParse(stored);
  if (!known.success) {
    return incoming;
  }
  const merged = gameSettingsPayloadSchema.safeParse(
    mergeGroups(known.data, incoming),
  );
  return merged.success ? merged.data : incoming;
}
