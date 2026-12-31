import type { Game } from "@miolos/core";
import type { Choice } from "@miolos/play/free-play/choice";
import { messages } from "@miolos/play/i18n";
import { useFreeHintsPerPuzzle } from "@miolos/play/play/free-hints";
import { hintLabel, hintsLeft } from "@miolos/play/play/hint-allowance";
import type { HintControl } from "@miolos/play/play/hint-readout";
import type { BoardEdits } from "@miolos/play/play/undo";
import { useSettings } from "@miolos/play/settings/settings";
import { durations, easeSettle, radii, spacing } from "@miolos/ui/tokens";
import {
  memo,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import { useTheme } from "../theme";
import { Button } from "../ui/button";
import type { BackTarget } from "../ui/back-link";
import { PlayTitle, type OwnedRules } from "../ui/play-title";
import { type } from "../ui/type";
import { ChoiceChips } from "./choice-chips";
import { ChoiceToggle } from "./choice-toggle";
import { ControlsRow, type ResetCopy } from "./controls-row";
import { hasHints } from "./has-hints";
import { HintContext } from "./hint-context";
import { MistakeMarks } from "./mistake-marks";
import { PlayPage } from "./play-page";
import { useAnnouncement } from "./use-announcement";
import { Text, useTextFit } from "../ui/text";

export type PlayGame = Exclude<Game, "termo">;

export interface PlayReadouts
  extends
    Pick<BoardEdits, "mistakesLeft">,
    Partial<
      Pick<BoardEdits, "onUndo" | "onRedo" | "onReset" | "fullButWrong">
    > {
  readonly progress: string;
  readonly hint: HintControl | null;
  readonly resetCopy?: ResetCopy;
}

const fade = {
  transitionProperty: "opacity",
  transitionDuration: durations.base,
  transitionTimingFunction: cubicBezier(...easeSettle),
} as const;

export function PlayFrame({
  game,
  back,
  choices = NO_CHOICES,
  picker,
  rules,
  underTitle,
  clock,
  state,
  children,
}: {
  readonly game: PlayGame;
  readonly back?: BackTarget;
  readonly choices?: readonly Choice[];
  readonly picker?: ReactNode;
  readonly rules?: OwnedRules | string | undefined;
  readonly underTitle?: ReactNode;
  readonly clock?: number;
  readonly state:
    | { readonly kind: "playing"; readonly readouts: PlayReadouts }
    | { readonly kind: "generating" | "loading" | "error" };
  readonly children: ReactNode;
}): ReactElement {
  const { palette } = useTheme();
  const reduced = useReducedMotion();
  const [closed, setClosed] = useState(0);
  const { kicker, play } = messages.games[game];
  const playing = state.kind === "playing";
  const readouts = playing ? state.readouts : null;
  const { mistakesLeft, onUndo, onRedo, onReset, resetCopy } =
    readouts ?? NO_EDITS;
  const frozen = mistakesLeft === 0;
  const fullText =
    readouts?.fullButWrong === true ? messages.play.fullButWrong : null;
  const hintless = !hasHints(game);
  const { used, explain, cell, ready, onReveal } = readouts?.hint ?? NO_HINT;
  const clocked = clock !== undefined;
  const { showClock } = useSettings();
  const hintNote = useMemo(
    () =>
      explain === null || cell === null || closed === used
        ? null
        : { text: explain, cell },
    [explain, cell, closed, used],
  );

  const controls = useMemo(
    () => (
      <ControlsRow
        game={game}
        clock={clocked}
        edits={playing ? { onUndo, onRedo, onReset, resetCopy } : null}
      >
        {frozen ? (
          <FrozenLine />
        ) : hintless ? null : (
          <HintButton
            game={game}
            waiting={!playing}
            used={used}
            ready={ready}
            onReveal={onReveal}
          />
        )}
      </ControlsRow>
    ),
    [
      game,
      clocked,
      playing,
      onUndo,
      onRedo,
      onReset,
      resetCopy,
      frozen,
      hintless,
      used,
      ready,
      onReveal,
    ],
  );

  useAnnouncement(explain, used);
  useAnnouncement(frozen ? messages.play.mistakes.frozen : null);
  useAnnouncement(fullText);
  useAnnouncement(
    state.kind === "generating" ? messages.freePlay.generating : null,
  );

  return (
    <PlayPage
      back={back}
      kicker={kicker}
      underTitle={underTitle}
      picker={picker}
      clock={showClock ? clock : undefined}
      onTouchStart={() => {
        setClosed(used);
      }}
      title={
        <PlayTitle
          title={play.title}
          rules={rules ?? play.rules}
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
      }
    >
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
        <Choices game={game} choices={choices} />
        <View style={{ flex: 1, justifyContent: "center" }}>
          <HintContext value={hintNote}>{children}</HintContext>
        </View>
      </Animated.View>
      {game === "minesweeper" ? null : <FullSlot text={fullText} />}
      {controls}
    </PlayPage>
  );
}

const NO_CHOICES: readonly Choice[] = [];

const NO_EDITS: Omit<PlayReadouts, "progress" | "hint"> = {
  mistakesLeft: null,
};

const NO_HINT: HintControl = {
  used: 0,
  explain: null,
  cell: null,
  ready: false,
  onReveal: () => undefined,
};

const Choices = memo(function Choices({
  game,
  choices,
}: {
  readonly game: PlayGame;
  readonly choices: readonly Choice[];
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: spacing[3],
        marginBottom: spacing[2],
      }}
    >
      {choices.map((choice) =>
        choice.toggle === undefined ? (
          <ChoiceChips key={choice.label} accent={game} choice={choice} />
        ) : (
          <ChoiceToggle
            key={choice.label}
            choice={choice}
            toggle={choice.toggle}
          />
        ),
      )}
    </View>
  );
});

function HintButton({
  game,
  waiting,
  used,
  ready,
  onReveal,
}: Pick<HintControl, "used" | "ready" | "onReveal"> & {
  readonly game: PlayGame;
  readonly waiting: boolean;
}) {
  const left = hintsLeft(useFreeHintsPerPuzzle(), used);

  return (
    <View aria-hidden={waiting}>
      <Button
        variant="accent"
        accent={game}
        label={messages.play.hint.short}
        badge={waiting ? "" : String(left)}
        accessibilityLabel={hintLabel(left)}
        disabled={!ready}
        onPress={onReveal}
      />
    </View>
  );
}

// The box is always there and overlaps the gap above the controls, so the line
// appears without moving the board (see ADR-0198).
function FullSlot({ text }: { readonly text: string | null }) {
  const { palette } = useTheme();
  const { scale, stacked } = useTextFit();
  const lines = stacked ? 2 : 1;

  return (
    <View
      testID="full-slot"
      style={{
        height: lines * type.note.lineHeight * scale,
        marginBottom: -spacing[3],
      }}
    >
      {text === null ? null : (
        <Text
          numberOfLines={lines}
          adjustsFontSizeToFit
          style={[type.note, { color: palette.ink, textAlign: "center" }]}
        >
          {text}
        </Text>
      )}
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
