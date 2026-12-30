"use client";

import { type TermoVariant } from "@miolos/games/termo";
import { FREE_PLAY_DATE } from "@miolos/play/free-play/catalog";
import { boardKey } from "@miolos/play/free-play/use-free-generation";
import {
  useFreeTermo,
  useFreeTermoBoard,
  type FreeTermoDeps,
  type FreeTermoPuzzle,
} from "@miolos/play/free-play/use-free-termo";
import { messages } from "@miolos/play/i18n";
import { useId, useState } from "react";

import { lazyChunk } from "../components/lazy-chunk";
import { accentVars } from "../play/accent";
import { FinishedBoard } from "../termo/board";
import { ClassicTermo, type TermoChrome } from "../termo/play-view";
import { EndingStage } from "../play/ending-stage";
import { FREE_PLAY_BACK } from "./back";
import { FreePlayErrorCard } from "./error-card";
import styles from "./free-play.module.css";
import { boardHost } from "./hosted-board";
import { FreePlaySolvedCard } from "./solved-card";
import { VariantTrigger } from "./variant-trigger";

const useVariants = lazyChunk(() => import("./termo-variants"));

const CHROME: TermoChrome = {
  back: FREE_PLAY_BACK,
  topTag: messages.freePlay.modeTag,
};

function useClassicBoard(puzzle: FreeTermoPuzzle) {
  return useFreeTermoBoard(puzzle.words[0] ?? "");
}

const useHostedTermo = boardHost(useClassicBoard);

export function TermoFreeScreen({ deps }: { readonly deps?: FreeTermoDeps }) {
  const [variant, setVariant] = useState<TermoVariant>("classico");
  const { phase, regenerate } = useFreeTermo(variant, deps);
  const [asks, setAsks] = useState(0);
  const chunk = useVariants(asks);
  const variants = chunk.state === "ready" ? chunk.value : null;
  const menuId = useId();
  const { current, host } = useHostedTermo(phase);

  const name = messages.freePlay.variant[variant];
  const chrome: TermoChrome = {
    ...CHROME,
    picker: (
      <>
        <VariantTrigger
          name={name}
          menuId={variants === null ? undefined : menuId}
          onClick={() => {
            if (variants === null) setAsks(asks + 1);
          }}
        />
        {variants !== null && (
          <variants.TermoVariantMenu
            id={menuId}
            value={variant}
            onChange={setVariant}
          />
        )}
      </>
    ),
  };

  if (phase.kind === "failed") {
    return (
      <main
        className={styles.solvedPage}
        style={accentVars("termo")}
        data-play-state="error"
      >
        <FreePlayErrorCard onRetry={regenerate} />
      </main>
    );
  }

  if (phase.kind === "ready" && variants !== null && variant !== "classico") {
    return (
      <variants.TermoVariants
        key={boardKey(phase)}
        variant={variant}
        words={phase.puzzle.words}
        chrome={chrome}
        onVariant={setVariant}
        onNext={regenerate}
      />
    );
  }

  const play = current?.board ?? null;
  const canonical = current?.puzzle.words[0] ?? "";

  return (
    <>
      {host}
      <EndingStage
        over={play !== null && play.state.status !== "playing"}
        won={play?.state.status === "solved"}
        ending={() =>
          play === null ? null : (
            <FreePlaySolvedCard
              game="termo"
              words={[canonical]}
              lost={play.state.status === "lost"}
              onAgain={regenerate}
            >
              <FinishedBoard guesses={play.state.guesses} />
            </FreePlaySolvedCard>
          )
        }
      >
        <ClassicTermo play={play} date={FREE_PLAY_DATE} chrome={chrome} />
      </EndingStage>
    </>
  );
}
