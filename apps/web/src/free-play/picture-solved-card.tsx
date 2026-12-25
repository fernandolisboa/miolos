"use client";

import type { Choice } from "@miolos/play/free-play/choice";
import type { SolvedPicture } from "@miolos/play/free-play/use-free-picture-board";
import { messages } from "@miolos/play/i18n";

import { PictureArt } from "../play/picture-art";
import styles from "./free-play.module.css";
import { FreePlaySolvedCard } from "./solved-card";

export interface PictureSolvedProps {
  readonly choices: readonly Choice[];
  readonly picture: SolvedPicture;
  readonly onAgain: () => void;
}

export function PictureSolvedCard({
  choices,
  picture,
  onAgain,
}: PictureSolvedProps) {
  return (
    <FreePlaySolvedCard
      game="nonogram"
      choices={choices}
      onAgain={onAgain}
      picture={
        <PictureArt
          picture={{ ...picture, label: messages.freePlay.solved.pictureAria }}
          className={styles.picture}
        />
      }
    />
  );
}
