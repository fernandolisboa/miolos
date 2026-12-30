"use client";

import {
  DEFAULT_FREE_PLAY_LEVEL,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import { levelChoice } from "@miolos/play/free-play/choice";
import {
  useFreeBinairo,
  type FreeBinairoDeps,
} from "@miolos/play/free-play/use-free-binairo";
import { useFreeBinairoBoard } from "@miolos/play/free-play/use-free-binairo-board";
import { messages } from "@miolos/play/i18n";
import { useState } from "react";

import boardStyles from "../binairo/binairo-screen.module.css";
import { BoardPanel, BoardPanelSkeleton } from "../binairo/board-panel";
import { FreeBoardFrame } from "./board-frame";
import { GeneratingNote } from "./generating-note";
import { boardHost } from "./hosted-board";
import { FreePlaySolvedCard } from "./solved-card";

const copy = messages.games.binairo.play;

const useHostedBinairo = boardHost(useFreeBinairoBoard);

export function BinairoFreeScreen({
  deps,
}: {
  readonly deps?: FreeBinairoDeps;
}) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const generation = useFreeBinairo(level, deps);
  const { current, host } = useHostedBinairo(generation.phase);
  const board = current?.board;
  const choices = [levelChoice(level, setLevel)];

  return (
    <>
      {host}
      <FreeBoardFrame
        game="binairo"
        pageModifier={boardStyles.pageBinairo ?? ""}
        choices={choices}
        generation={generation}
        readouts={
          board === undefined
            ? null
            : {
                progressShort: copy.progressShort(board.filled, board.total),
                progressLong: copy.progressLong(board.filled, board.total),
                hint: board.hint,
                ...board.controls.edits,
              }
        }
        over={board?.state.status === "solved"}
        ending={() => (
          <FreePlaySolvedCard
            game="binairo"
            choices={choices}
            onAgain={generation.regenerate}
          />
        )}
        skeleton={<BoardPanelSkeleton overlay={<GeneratingNote />} />}
      >
        {board && <BoardPanel state={board.state} controls={board.controls} />}
      </FreeBoardFrame>
    </>
  );
}
