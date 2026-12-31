import type { MedalId } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { earnedMedals, type EarnedMedal } from "@miolos/play/medals/art";
import { medalCopy } from "@miolos/play/medals/copy";
import { useMedals } from "@miolos/play/medals/use-medals";
import { radii, shadows, spacing } from "@miolos/ui/tokens";
import { useState } from "react";
import { Pressable, View, type LayoutRectangle } from "react-native";

import { alpha, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { SectionHeading } from "../ui/section-heading";
import { type } from "../ui/type";
import { MedalPicture } from "./medal-picture";
import { Text, useTextFit } from "../ui/text";

const TIP_WIDTH = 220;

export function Medals() {
  const read = useMedals();
  const { palette } = useTheme();
  const { scale } = useTextFit();
  const [openId, setOpenId] = useState<MedalId>();
  const [width, setWidth] = useState(0);
  const [boxes, setBoxes] = useState<Partial<Record<MedalId, LayoutRectangle>>>(
    {},
  );
  const shown = earnedMedals(read?.medals ?? []);
  if (shown.length === 0) {
    return null;
  }
  const box = openId === undefined ? undefined : boxes[openId];
  const tipWidth = Math.min(TIP_WIDTH * scale, width);

  return (
    <View style={{ marginTop: spacing[8], zIndex: 1 }}>
      <SectionHeading>{messages.medals.title}</SectionHeading>
      <View
        testID="medal-list"
        onLayout={({ nativeEvent: { layout } }) => {
          setWidth(layout.width);
        }}
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          rowGap: spacing[5],
          columnGap: spacing[2],
          marginTop: spacing[4],
        }}
      >
        {shown.map((medal) => (
          <Medal
            key={medal.id}
            {...medal}
            open={openId === medal.id}
            onPress={() => {
              setOpenId(openId === medal.id ? undefined : medal.id);
            }}
            onPlace={(layout) => {
              setBoxes((all) => ({ ...all, [medal.id]: layout }));
            }}
          />
        ))}
        {openId === undefined || box === undefined ? null : (
          <View
            testID="medal-tip"
            aria-hidden
            style={{
              position: "absolute",
              zIndex: 1,
              top: box.y + box.height + spacing[2],
              left: Math.max(
                0,
                Math.min(
                  box.x + box.width / 2 - tipWidth / 2,
                  width - tipWidth,
                ),
              ),
              width: tipWidth,
            }}
          >
            <Raised
              offset={shadows.sm}
              shadowColor={alpha(palette.ink, 0.1)}
              faceStyle={{
                paddingVertical: spacing[2],
                paddingHorizontal: spacing[3],
                backgroundColor: palette.paperCard,
                borderWidth: 1,
                borderColor: palette.line,
                borderRadius: radii.base,
              }}
            >
              <Text
                style={[type.note, { textAlign: "center", color: palette.ink }]}
              >
                {medalCopy[openId].description}
              </Text>
            </Raised>
          </View>
        )}
      </View>
    </View>
  );
}

function Medal({
  id,
  art,
  tilt,
  open,
  onPress,
  onPlace,
}: EarnedMedal & {
  readonly open: boolean;
  readonly onPress: () => void;
  readonly onPlace: (layout: LayoutRectangle) => void;
}) {
  const { palette } = useTheme();
  const { scale } = useTextFit();
  const { name, description } = medalCopy[id];

  return (
    <View
      testID={`medal-${id}`}
      onLayout={({ nativeEvent: { layout } }) => {
        onPlace(layout);
      }}
      style={{ width: 104 * scale }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityHint={description}
        aria-expanded={open}
        onPress={onPress}
        style={{
          alignItems: "center",
          gap: spacing[2],
          paddingTop: spacing[1],
        }}
      >
        <View aria-hidden style={{ transform: [{ rotate: `${tilt}deg` }] }}>
          <MedalPicture art={art} />
        </View>
        <Text
          style={[
            type.button,
            {
              fontSize: 13,
              lineHeight: 16,
              textAlign: "center",
              color: palette.ink,
            },
          ]}
        >
          {name}
        </Text>
      </Pressable>
    </View>
  );
}
