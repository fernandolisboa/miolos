import type { Accent } from "@miolos/ui/accents";
import { spacing } from "@miolos/ui/tokens";
import { useWindowDimensions, View } from "react-native";

import { Chip, useRoomy } from "./chip";

const ONE_ROW = 560;

export function ChipGroup<K extends string>({
  label,
  options,
  selected,
  accent,
  onSelect,
}: {
  readonly label: string;
  readonly options: readonly {
    readonly key: K;
    readonly label: string;
    readonly accessibilityLabel?: string;
  }[];
  readonly selected: K;
  readonly accent: Accent;
  readonly onSelect: (key: K) => void;
}) {
  const gap = useRoomy() ? spacing[2] : spacing[1];
  const { width } = useWindowDimensions();
  // Four chips do not fit one row on a phone: two by two, never three and one.
  const rows =
    options.length === 4 && width < ONE_ROW
      ? [options.slice(0, 2), options.slice(2)]
      : [options];

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ gap }}
    >
      {rows.map((row) => (
        <View
          key={row[0]?.key}
          testID="chip-row"
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: rows.length > 1 ? "center" : "flex-start",
            gap,
          }}
        >
          {row.map((option) => (
            <Chip
              key={option.key}
              label={option.label}
              accessibilityLabel={option.accessibilityLabel}
              selected={option.key === selected}
              accent={accent}
              onPress={() => {
                onSelect(option.key);
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
