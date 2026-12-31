import {
  clueBarText,
  clueListText,
  clueName,
} from "@miolos/play/crossword/cell-view";
import {
  activeEntry,
  indexOf,
  type CrosswordDirection,
} from "@miolos/play/crossword/grid";
import type { CrosswordPlayState } from "@miolos/play/crossword/state";
import { messages } from "@miolos/play/i18n";
import { radii, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { type } from "../ui/type";
import { Text, useTextFit } from "../ui/text";

const copy = messages.games.crossword.play;
const LINE_HEIGHT = 19.5;
const BORDER = 1.5;
const MEDIUM = "InstrumentSans-600";

export function CluePanel({
  state: { clues, selected, direction, size },
  onSelect,
}: {
  readonly state: CrosswordPlayState;
  readonly onSelect: (index: number, direction: CrosswordDirection) => void;
}) {
  const [open, setOpen] = useState(false);
  const active = activeEntry(clues, selected, direction, size);

  return (
    <>
      <ClueRow
        text={clueBarText(clues, selected, direction, size) ?? ""}
        open={open}
        onToggle={() => {
          setOpen((now) => !now);
        }}
      />
      {open ? (
        <ClueList
          clues={clues}
          active={active}
          onSelect={(clue) => {
            setOpen(false);
            onSelect(indexOf(clue.row, clue.col, size), clue.direction);
          }}
        />
      ) : null}
    </>
  );
}

export function ClueRowSkeleton() {
  return <ClueRow text={copy.cluePrompt} open={false} />;
}

function ClueRow({
  text,
  open,
  onToggle,
}: {
  readonly text: string;
  readonly open: boolean;
  readonly onToggle?: () => void;
}) {
  const { palette } = useTheme();
  const { scale, stacked } = useTextFit();
  const lines = scale > 1 ? 4 : 2;
  const box = {
    borderWidth: BORDER,
    borderColor: palette.line,
    borderRadius: radii.base,
  } as const;

  return (
    <View
      testID="clue-row"
      style={{
        flexDirection: stacked ? "column" : "row",
        gap: spacing[2],
      }}
    >
      <View
        testID="clue-bar"
        style={[
          box,
          {
            flex: stacked ? undefined : 1,
            height: lines * LINE_HEIGHT * scale + 2 * (spacing[2] + BORDER),
            justifyContent: "center",
            paddingVertical: spacing[2],
            paddingHorizontal: spacing[3],
            backgroundColor: palette.paperTint,
          },
        ]}
      >
        <Text
          numberOfLines={lines}
          style={[
            type.button,
            { fontSize: 15, lineHeight: LINE_HEIGHT, color: palette.ink },
          ]}
        >
          {text}
        </Text>
      </View>
      <Pressable
        testID="clues-toggle"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        disabled={onToggle === undefined}
        onPress={onToggle}
        style={[
          box,
          {
            justifyContent: "center",
            alignItems: "center",
            minHeight: touchTargetMin,
            paddingHorizontal: spacing[3],
            backgroundColor: open ? palette.paperTint : palette.paperCard,
          },
        ]}
      >
        <Text style={[type.button, { color: palette.ink }]}>
          {copy.cluesHeading}
        </Text>
      </Pressable>
    </View>
  );
}

function ClueList({
  clues,
  active,
  onSelect,
}: {
  readonly clues: CrosswordPlayState["clues"];
  readonly active: CrosswordPlayState["clues"][number] | undefined;
  readonly onSelect: (clue: CrosswordPlayState["clues"][number]) => void;
}) {
  const { palette } = useTheme();
  const heading = [
    type.note,
    { fontFamily: MEDIUM, color: palette.ink2 },
  ] as const;

  return (
    <View testID="clue-list" style={{ gap: spacing[4] }}>
      <Text
        accessibilityRole="header"
        style={[...heading, { textTransform: "uppercase" }]}
      >
        {copy.cluesHeading}
      </Text>
      {(["across", "down"] as const).map((direction) => (
        <View key={direction} style={{ gap: spacing[1] }}>
          <Text accessibilityRole="header" style={heading}>
            {copy.direction[direction]}
          </Text>
          {clues
            .filter((clue) => clue.direction === direction)
            .map((clue) => {
              const current = clue === active;
              return (
                <Pressable
                  key={clue.number}
                  testID={`clue-${direction}-${clue.number}`}
                  accessibilityRole="button"
                  accessibilityLabel={clueName(clue)}
                  accessibilityState={{ selected: current }}
                  onPress={() => {
                    onSelect(clue);
                  }}
                  style={{
                    paddingVertical: spacing[1],
                    paddingHorizontal: spacing[2],
                    borderWidth: BORDER,
                    borderRadius: radii.base,
                    borderColor: current
                      ? palette.accentCrossword
                      : "transparent",
                    backgroundColor: current
                      ? accentTint(palette, "crossword", 0.14)
                      : "transparent",
                  }}
                >
                  <Text
                    style={[
                      type.body,
                      {
                        fontSize: 14,
                        lineHeight: 20,
                        color: palette.ink,
                      },
                      current ? { fontFamily: MEDIUM } : null,
                    ]}
                  >
                    {clueListText(clue)}
                  </Text>
                </Pressable>
              );
            })}
        </View>
      ))}
    </View>
  );
}
