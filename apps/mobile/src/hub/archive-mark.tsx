import { View } from "react-native";

import { useTheme } from "../theme";

const WEEKS = 3;
const DAYS = 7;
const INKED = 19;

export function ArchiveMark() {
  const { palette } = useTheme();

  return (
    <View testID="archive-mark" style={{ gap: 2 }}>
      {Array.from({ length: WEEKS }, (_, week) => (
        <View key={week} style={{ flexDirection: "row", gap: 2 }}>
          {Array.from({ length: DAYS }, (_, day) => (
            <View
              key={day}
              testID="archive-mark-day"
              style={{
                flex: 1,
                height: 5,
                borderRadius: 1,
                backgroundColor:
                  week * DAYS + day === INKED ? palette.ink : palette.line,
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
