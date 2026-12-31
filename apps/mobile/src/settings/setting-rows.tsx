import { messages } from "@miolos/play/i18n";
import type { SettingRow } from "@miolos/play/settings/game-settings";
import { spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { copy } from "../copy";
import { useTheme } from "../theme";
import { Switch } from "../ui/switch";
import { type } from "../ui/type";
import { RadioOption } from "./radio-option";
import { Text } from "../ui/text";

const games = messages.settings.games;
// The site's words for these two name a mouse and a key.
const hints: Readonly<Partial<Record<string, string>>> = copy.settings.hints;

export function SettingRows({
  rows,
}: {
  readonly rows: readonly SettingRow[];
}) {
  const { palette } = useTheme();

  return (
    <View
      style={{
        gap: spacing[4],
        paddingTop: spacing[4],
        paddingBottom: spacing[4],
      }}
    >
      {rows.map((row) => (
        <View
          key={row.key}
          style={{ alignItems: "flex-start", gap: spacing[4] }}
        >
          <View style={{ gap: spacing[1] }}>
            <Text
              style={[
                type.body,
                { fontSize: 15, lineHeight: 21, color: palette.ink },
              ]}
            >
              {row.text.label}
            </Text>
            <Text style={[type.body, { color: palette.ink2 }]}>
              {hints[row.key] ?? row.text.hint}
            </Text>
          </View>
          <Control row={row} />
        </View>
      ))}
    </View>
  );
}

function Control({ row }: { readonly row: SettingRow }) {
  if (row.kind === "switch") {
    return (
      <Switch
        checked={row.checked}
        label={row.checked ? games.on : games.off}
        accessibilityLabel={row.text.label}
        onToggle={row.set}
      />
    );
  }

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={row.text.label}
      style={{
        alignSelf: row.stacked ? "stretch" : "auto",
        flexDirection: row.stacked ? "column" : "row",
        flexWrap: row.stacked ? "nowrap" : "wrap",
        gap: spacing[2],
      }}
    >
      {row.options.map(({ value, label }) => (
        <RadioOption
          key={value}
          label={label}
          checked={value === row.value}
          onPress={() => {
            row.set(value);
          }}
        />
      ))}
    </View>
  );
}
