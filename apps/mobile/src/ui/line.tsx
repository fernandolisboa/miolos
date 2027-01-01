import { spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";

import { useTheme } from "../theme";
import { Text } from "./text";
import { type } from "./type";

export function Line({
  children,
  quiet = false,
}: {
  readonly children: ReactNode;
  readonly quiet?: boolean;
}) {
  const { palette } = useTheme();

  return (
    <Text
      style={[
        type.body,
        {
          marginTop: spacing[3],
          lineHeight: 22,
          color: quiet ? palette.ink2 : palette.ink,
        },
      ]}
    >
      {children}
    </Text>
  );
}
