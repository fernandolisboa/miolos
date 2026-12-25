import {
  TERMO_VARIANTS,
  type TermoBoardStatus,
  type TermoVariant,
} from "@miolos/games/termo";
import { choiceLabel, type Choice } from "@miolos/play/free-play/choice";
import { termoVariantChoice } from "@miolos/play/free-play/termo-variant-choice";
import { boardKey } from "@miolos/play/free-play/use-free-generation";
import {
  useFreeTermo,
  useFreeTermoBoard,
  type FreeTermoDeps,
} from "@miolos/play/free-play/use-free-termo";
import { useTermoVariant } from "@miolos/play/free-play/use-termo-variant";
import { messages } from "@miolos/play/i18n";
import { useMemo, useState, type ReactNode } from "react";
import { View } from "react-native";

import { EndingStage } from "../play/ending-stage";
import { REVEAL_MS } from "../termo/termo-board";
import { TermoFrame } from "../termo/termo-frame";
import {
  FinishedBoards,
  TermoSkeleton,
  TermoView,
  type TermoGame,
} from "../termo/termo-view";
import { useTermoHaptics } from "../termo/use-termo-haptics";
import type { OwnedRules } from "../ui/play-title";
import { RulesSheet } from "../ui/rules-sheet";
import { FreePlayErrorCard } from "./error-card";
import { FreePlaySolvedCard } from "./solved-card";
import { VariantSheet, VariantTrigger } from "./variant-picker";

const variantRules = messages.freePlay.variant.rules;

export function TermoFreeScreen({ deps }: { readonly deps?: FreeTermoDeps }) {
  const [variant, setVariant] = useState<TermoVariant>("classico");
  const [sheet, setSheet] = useState<"variant" | "rules" | null>(null);
  const { phase, regenerate } = useFreeTermo(variant, deps);

  const choice = termoVariantChoice(variant, setVariant);
  const closeSheet = () => {
    setSheet(null);
  };
  const frame = {
    variant,
    rules: {
      open: sheet === "rules",
      onOpen: () => {
        setSheet("rules");
      },
    },
    picker: (
      <VariantTrigger
        name={choiceLabel(choice)}
        open={sheet === "variant"}
        onPress={() => {
          setSheet("variant");
        }}
      />
    ),
  };

  return (
    <>
      {phase.kind === "ready" ? (
        <FreeGame
          key={boardKey(phase)}
          {...frame}
          choice={choice}
          words={phase.puzzle.words}
          onNext={regenerate}
        />
      ) : (
        <TermoFrame {...frame} used={0}>
          {phase.kind === "failed" ? (
            <View style={{ flex: 1, justifyContent: "center" }}>
              <FreePlayErrorCard game="termo" onRetry={regenerate} />
            </View>
          ) : (
            <TermoSkeleton variant={variant} />
          )}
        </TermoFrame>
      )}
      <VariantSheet
        game="termo"
        choice={choice}
        rules={variantRules[variant]}
        visible={sheet === "variant"}
        onClose={closeSheet}
      />
      <RulesSheet
        visible={sheet === "rules"}
        text={
          variant === "classico"
            ? messages.games.termo.play.rules
            : variantRules[variant]
        }
        accent="termo"
        onClose={closeSheet}
      />
    </>
  );
}

interface GameProps {
  readonly variant: TermoVariant;
  readonly picker: ReactNode;
  readonly rules: OwnedRules;
  readonly choice: Choice;
  readonly words: readonly string[];
  readonly onNext: () => void;
}

function FreeGame(props: GameProps) {
  return props.variant === "classico" ? (
    <ClassicGame {...props} />
  ) : (
    <VariantGame {...props} />
  );
}

function ClassicGame(props: GameProps) {
  const play = useFreeTermoBoard(props.words[0] ?? "");
  const { state, activeRow, heldRow, keyboardState } = play;
  const keyStates = useMemo(() => [keyboardState], [keyboardState]);

  return (
    <Stage
      {...props}
      game={{
        ...play,
        keyStates,
        boards: [
          { guesses: state.guesses, activeRow, heldRow, editable: true },
        ],
      }}
      status={state.status === "solved" ? "won" : state.status}
      used={play.used}
    />
  );
}

function VariantGame(props: GameProps) {
  const play = useTermoVariant(
    props.words,
    TERMO_VARIANTS[props.variant].maxGuesses,
  );

  return (
    <Stage
      {...props}
      game={{ ...play, keyStates: play.keyboardStates }}
      status={play.judged.status}
      used={play.state.guesses.length}
    />
  );
}

function Stage({
  variant,
  choice,
  words,
  onNext,
  game,
  status,
  used,
  ...frame
}: GameProps & {
  readonly game: TermoGame;
  readonly status: TermoBoardStatus;
  readonly used: number;
}) {
  useTermoHaptics(game.state, status);

  return (
    <EndingStage
      over={status !== "playing"}
      won={status === "won"}
      lead={REVEAL_MS}
      ending={() => (
        <FreePlaySolvedCard
          game="termo"
          choices={variant === "classico" ? undefined : [choice]}
          picture={<FinishedBoards variant={variant} boards={game.boards} />}
          words={words}
          lost={status === "lost"}
          onAgain={onNext}
        />
      )}
    >
      {(glowing) => (
        <TermoFrame {...frame} variant={variant} used={used}>
          <TermoView variant={variant} game={game} glowing={glowing} />
        </TermoFrame>
      )}
    </EndingStage>
  );
}
