import { shadows, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";

import { alpha, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { SectionHeading } from "../ui/section-heading";

export function Card({
  heading,
  children,
}: {
  readonly heading: string;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();

  return (
    <Raised
      offset={shadows.sm}
      shadowColor={alpha(palette.ink, 0.12)}
      faceStyle={{
        paddingTop: spacing[4],
        paddingHorizontal: spacing[4],
        paddingBottom: spacing[5],
        backgroundColor: palette.paperCard,
        borderWidth: 1,
        borderColor: palette.line,
      }}
    >
      <SectionHeading>{heading}</SectionHeading>
      {children}
    </Raised>
  );
}
