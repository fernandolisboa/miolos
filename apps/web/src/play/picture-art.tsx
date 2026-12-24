"use client";

import {
  pictureOutline,
  picturePath,
  tonesFit,
} from "@miolos/play/play/picture-path";
import type { ConclusionPicture } from "@miolos/play/play/types";
import { useSettings } from "@miolos/play/settings/settings";
import { useContext } from "react";

import { JustEnded } from "./just-ended";
import styles from "./picture-art.module.css";

export function PictureArt({
  picture,
  className,
}: {
  readonly picture: ConclusionPicture;
  readonly className: string | undefined;
}) {
  const { size, cells, tones } = picture;
  const justEnded = useContext(JustEnded);
  const { endAnimation } = useSettings();
  const painted =
    tones !== undefined && tonesFit(tones, cells) ? tones : undefined;

  return (
    <svg
      className={className}
      role="img"
      aria-label={picture.label}
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      shapeRendering="crispEdges"
    >
      <path d={picturePath(size, cells, 1)} />
      {painted !== undefined && (
        <g
          className={justEnded && endAnimation ? styles.wipe : undefined}
          data-toned=""
        >
          {[...new Set(painted.replaceAll(".", ""))].map((tone) => (
            <path
              key={tone}
              d={picturePath(size, painted, tone)}
              style={{ fill: `var(--tone-${tone})` }}
            />
          ))}
          <path
            className={styles.outline}
            d={pictureOutline(size, cells)}
            vectorEffect="non-scaling-stroke"
          />
        </g>
      )}
    </svg>
  );
}
