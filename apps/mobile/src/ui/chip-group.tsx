import type { Accent } from "@miolos/ui/accents";
import { spacing } from "@miolos/ui/tokens";
import { useWindowDimensions, View } from "react-native";

import { Chip } from "./chip";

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
  const roomy = useWindowDimensions().width > 400;

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: roomy ? spacing[2] : spacing[1],
      }}
    >
      {options.map((option) => (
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
  );
}
