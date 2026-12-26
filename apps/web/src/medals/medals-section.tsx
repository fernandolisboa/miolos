"use client";

import { useLayoutEffect, useRef } from "react";

import { messages } from "@miolos/play/i18n";
import { earnedMedals, type EarnedMedal } from "@miolos/play/medals/art";
import { medalCopy } from "@miolos/play/medals/copy";
import { useMedals } from "@miolos/play/medals/use-medals";

import { useTip } from "../play/use-tip";
import { MedalPicture } from "./medal-picture";
import styles from "./medals-section.module.css";

const VIEWPORT_MARGIN_PX = 8;

export function tipShift(
  left: number,
  right: number,
  viewportWidth: number,
): number {
  const edge = viewportWidth - VIEWPORT_MARGIN_PX;
  if (left < VIEWPORT_MARGIN_PX) return VIEWPORT_MARGIN_PX - left;
  return right > edge ? edge - right : 0;
}

export function MedalsSection() {
  const medals = useMedals();
  if (medals === undefined || medals === null) {
    return null;
  }
  const shown = earnedMedals(medals.medals);
  if (shown.length === 0) {
    return null;
  }
  return (
    <section className={styles.medals}>
      <h2 className={styles.heading}>{messages.medals.title}</h2>

      <ul role="list" className={styles.list}>
        {shown.map((medal) => (
          <Medal key={medal.id} {...medal} />
        ))}
      </ul>
    </section>
  );
}

function Medal({ id, art, tilt }: EarnedMedal) {
  const [open, tipId, rootProps, buttonProps] = useTip<HTMLLIElement>();
  const tipRef = useRef<HTMLSpanElement>(null);
  const copy = medalCopy[id];

  useLayoutEffect(() => {
    const tip = tipRef.current;
    if (!open || tip === null) return;
    tip.style.setProperty("--tip-shift", "0px");
    const { left, right } = tip.getBoundingClientRect();
    const shift = tipShift(left, right, document.documentElement.clientWidth);
    tip.style.setProperty("--tip-shift", `${String(shift)}px`);
  }, [open]);

  return (
    <li className={styles.medal} {...rootProps}>
      <button type="button" className={styles.button} {...buttonProps}>
        <span className={styles.tilt} style={{ rotate: `${String(tilt)}deg` }}>
          <MedalPicture art={art} />
        </span>
        <span className={styles.name}>{copy.name}</span>
      </button>
      <span
        ref={tipRef}
        id={tipId}
        role="tooltip"
        hidden={!open}
        className={styles.tip}
      >
        {copy.description}
      </span>
    </li>
  );
}
