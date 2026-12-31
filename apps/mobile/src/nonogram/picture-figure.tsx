import type { ConclusionPicture } from "@miolos/play/play/types";
import { durations, easeSettle, spacing } from "@miolos/ui/tokens";
import { View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import { useTheme } from "../theme";
import { type } from "../ui/type";
import { PictureArt } from "./picture-art";
import { Text } from "../ui/text";

const SIDE = 104;
const TILT = "-2deg";

const settle = {
  animationName: {
    from: { opacity: 0, transform: [{ scale: 0.94 }, { rotate: "-3deg" }] },
    to: { opacity: 1, transform: [{ scale: 1 }, { rotate: TILT }] },
  },
  animationDuration: durations.slow,
  animationDelay: durations.fast,
  animationTimingFunction: cubicBezier(...easeSettle),
  animationFillMode: "both",
} as const;

export function PictureFigure({
  picture,
  fresh,
}: {
  readonly picture: ConclusionPicture;
  readonly fresh: boolean;
}) {
  const { palette } = useTheme();
  const reduced = useReducedMotion();
  const caption = {
    textAlign: "center",
    textTransform: "uppercase",
  } as const;

  return (
    <>
      <Animated.View
        testID="picture-settle"
        style={[{ transform: [{ rotate: TILT }] }, reduced ? null : settle]}
      >
        <PictureArt
          picture={picture}
          label={picture.label}
          side={SIDE}
          fresh={fresh}
        />
      </Animated.View>
      {picture.name === undefined ? null : (
        <View
          style={{
            alignItems: "center",
            gap: spacing[2],
            marginTop: spacing[3],
          }}
        >
          {picture.lead === undefined ? null : (
            <Text
              style={[
                type.note,
                caption,
                {
                  fontSize: 11,
                  lineHeight: 17,
                  letterSpacing: 11 * 0.14,
                  color: palette.ink2,
                },
              ]}
            >
              {picture.lead}
            </Text>
          )}
          <Text
            style={[
              type.cellGiven,
              caption,
              {
                fontSize: 18,
                lineHeight: 27,
                letterSpacing: 18 * 0.06,
                color: palette.ink,
              },
            ]}
          >
            {picture.name}
          </Text>
        </View>
      )}
    </>
  );
}
