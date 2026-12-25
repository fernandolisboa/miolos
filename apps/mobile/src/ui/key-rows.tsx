import type { KeySlot } from "@miolos/play/play/qwerty";
import { spacing } from "@miolos/ui/tokens";
import { Fragment, type ReactNode } from "react";
import { View, type ViewStyle } from "react-native";

const PAD = { paddingHorizontal: spacing[1] / 2 };

export function KeyRows({
  rows,
  letterWidth,
  children,
}: {
  readonly rows: readonly (readonly KeySlot[])[];
  readonly letterWidth: number;
  readonly children: (id: string, style: ViewStyle) => ReactNode;
}) {
  const letter = { ...PAD, width: `${letterWidth}%` } as const;
  const command = { ...PAD, flex: 1 };

  return (
    <View style={{ gap: spacing[1] }}>
      {rows.map((row, at) => (
        <View key={at} style={{ flexDirection: "row" }}>
          <View
            style={{
              width: `${(((row[0]?.column ?? 1) - 1) / 2) * letterWidth}%`,
            }}
          />
          {row.map(({ id }) => (
            <Fragment key={id}>
              {children(id, id.length === 1 ? letter : command)}
            </Fragment>
          ))}
        </View>
      ))}
    </View>
  );
}
