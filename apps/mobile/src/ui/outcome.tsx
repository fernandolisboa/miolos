import { spacing } from "@miolos/ui/tokens";

import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { Line } from "./line";
import { Text } from "./text";
import { type } from "./type";

export function Outcome({
  title,
  body,
}: {
  readonly title?: string;
  readonly body: readonly string[];
}) {
  const { palette } = useTheme();
  useAnnouncement([title, ...body].filter(Boolean).join(" "));

  return (
    <>
      {title === undefined ? null : (
        <Text
          style={[
            type.invitation,
            { fontSize: 19, marginTop: spacing[4], color: palette.ink },
          ]}
        >
          {title}
        </Text>
      )}
      {body.map((line) => (
        <Line key={line}>{line}</Line>
      ))}
    </>
  );
}
