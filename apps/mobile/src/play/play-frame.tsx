import type { Game } from "@miolos/core";
import type { Choice } from "@miolos/play/free-play/choice";
import { messages, routes } from "@miolos/play/i18n";
import { useFreeHintsPerPuzzle } from "@miolos/play/play/free-hints";
import { hintLabel, hintsLeft } from "@miolos/play/play/hint-allowance";
import type { HintReadout } from "@miolos/play/play/hint-readout";
import type { BoardEdits } from "@miolos/play/play/undo";
import { durations, easeSettle, radii, spacing } from "@miolos/ui/tokens";
import {
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { AccessibilityInfo, Text, View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import { useTheme } from "../theme";
import { BackLink } from "../ui/back-link";
import { Button } from "../ui/button";
import { ChipGroup } from "../ui/chip-group";
import { Desk } from "../ui/desk";
import { PlayTitle } from "../ui/play-title";
import { type } from "../ui/type";
import { ControlsRow } from "./controls-row";
import { HintContext } from "./hint-context";
import { MistakeMarks } from "./mistake-marks";

export type PlayGame = Exclude<Game, "termo">;

export interface PlayReadouts extends BoardEdits {
  readonly progress: string;
  readonly hint: HintReadout & {
    readonly ready: boolean;
    readonly onReveal: () => void;
  };
}

const fade = {
  transitionProperty: "opacity",
  transitionDuration: durations.base,
  transitionTimingFunction: cubicBezier(...easeSettle),
} as const;

function useAnnouncement(text: string | null, turn = 0): void {
  useEffect(() => {
    if (text !== null) {
      AccessibilityInfo.announceForAccessibility(text);
    }
  }, [text, turn]);
}

export function PlayFrame({
  game,
  choices,
  state,
  children,
}: {
  readonly game: PlayGame;
  readonly choices: readonly Choice[];
  readonly state:
    | { readonly kind: "playing"; readonly readouts: PlayReadouts }
    | { readonly kind: "generating" | "error" };
  readonly children: ReactNode;
}): ReactElement {
  const { palette } = useTheme();
  const reduced = useReducedMotion();
  const [closed, setClosed] = useState(0);
  const { kicker, play } = messages.games[game];
  const readouts = state.kind === "playing" ? state.readouts : null;
  const mistakesLeft = readouts?.mistakesLeft ?? null;
  const frozen = mistakesLeft === 0;
  const { used, explain, cell } = readouts?.hint ?? NO_HINT;
  const note = useMemo(
    () =>
      explain === null || cell === null || closed === used
        ? null
        : { text: explain, cell },
    [explain, cell, closed, used],
  );

  useAnnouncement(explain, used);
  useAnnouncement(frozen ? messages.play.mistakes.frozen : null);
  useAnnouncement(
    state.kind === "generating" ? messages.freePlay.generating : null,
  );

  return (
    <Desk>
      <View
        testID="play-frame"
        onTouchStart={() => {
          setClosed(used);
        }}
        style={{
          flexGrow: 1,
          paddingTop: spacing[3],
          paddingHorizontal: spacing[4],
          paddingBottom: spacing[5],
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing[3],
          }}
        >
          <BackLink
            href={routes.freePlay}
            label={messages.freePlay.back}
            accessibilityLabel={messages.freePlay.backToIndexAria}
          />
          <Text style={[type.kicker, { color: palette.ink2 }]}>{kicker}</Text>
        </View>
        <View style={{ marginTop: 13, marginBottom: 7 }}>
          <PlayTitle
            title={play.title}
            rules={play.rules}
            rulesLabel={messages.play.rulesAria}
            accent={game}
          >
            {mistakesLeft === null ? null : (
              <View style={{ alignSelf: "center" }}>
                <MistakeMarks left={mistakesLeft} accent={game} />
              </View>
            )}
            <Text
              style={[
                type.note,
                { color: palette.ink2, fontVariant: ["tabular-nums"] },
              ]}
            >
              {readouts?.progress}
            </Text>
          </PlayTitle>
        </View>
        <Animated.View
          testID="play-board"
          // Android fades each layer alone without this, clipped to the bounds the
          // side padding widens for the card's shadow.
          needsOffscreenAlphaCompositing={frozen}
          style={[
            {
              flex: 1,
              marginHorizontal: -spacing[4],
              paddingHorizontal: spacing[4],
              opacity: 1,
            },
            frozen ? { opacity: 0.55, filter: [{ grayscale: 0.6 }] } : null,
            reduced ? null : fade,
          ]}
        >
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "center",
              columnGap: spacing[3],
              marginBottom: spacing[2],
            }}
          >
            {choices.map((choice) => (
              <ChipGroup
                key={choice.label}
                label={choice.label}
                accent={game}
                selected={choice.selected}
                options={choice.options.map(({ key, label, aria }) => ({
                  key,
                  label,
                  accessibilityLabel: aria,
                }))}
                onSelect={choice.onSelect}
              />
            ))}
          </View>
          <View style={{ flex: 1, justifyContent: "center" }}>
            <HintContext value={note}>{children}</HintContext>
          </View>
        </Animated.View>
        <ControlsRow game={game} edits={readouts}>
          {frozen ? (
            <FrozenLine />
          ) : (
            <HintButton game={game} hint={readouts?.hint ?? null} />
          )}
        </ControlsRow>
      </View>
    </Desk>
  );
}

const NO_HINT = { used: 0, explain: null, cell: null };

function HintButton({
  game,
  hint,
}: {
  readonly game: PlayGame;
  readonly hint: PlayReadouts["hint"] | null;
}) {
  const left = hintsLeft(useFreeHintsPerPuzzle(), hint?.used ?? 0);

  return (
    <View aria-hidden={hint === null}>
      <Button
        variant="accent"
        accent={game}
        label={messages.play.hint.short}
        badge={hint === null ? "" : String(left)}
        accessibilityLabel={hintLabel(left)}
        disabled={hint?.ready !== true}
        onPress={() => {
          hint?.onReveal();
        }}
      />
    </View>
  );
}

function FrozenLine() {
  const { palette } = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={messages.play.mistakes.frozen}
      style={{
        minHeight: 48,
        justifyContent: "center",
        paddingHorizontal: spacing[5],
        backgroundColor: palette.paperCard,
        borderWidth: 1.5,
        borderStyle: "dashed",
        borderColor: palette.accentApp,
        borderRadius: radii.base,
      }}
    >
      <Text style={[type.button, { color: palette.ink }]}>
        {messages.play.mistakes.frozenShort}
      </Text>
    </View>
  );
}
