import { BINAIRO_DIGITS, isActiveDigit } from "@miolos/play/binairo/digits";
import type { PaintMode } from "@miolos/play/binairo/state";
import { messages } from "@miolos/play/i18n";
import { useSettings } from "@miolos/play/settings/settings";

import { InfoTip, InfoTipSkeleton } from "../play/info-tip";
import styles from "./binairo-screen.module.css";

const copy = messages.games.binairo.play.controls;

function Affordance({ paint }: { readonly paint: PaintMode }) {
  const first = useSettings().games.binairo.firstValue;
  const left = paint.kind === "paint" ? paint.value : first;
  return (
    <span className={styles.affordance}>
      <InfoTip text={copy.affordance(left)} align="center" />
    </span>
  );
}

export function Controls({
  paint,
  onToggleMode,
}: {
  readonly paint: PaintMode;
  readonly onToggleMode: (value: 0 | 1) => void;
}) {
  return (
    <div className={styles.controls}>
      <div className={styles.digits}>
        {BINAIRO_DIGITS.map(({ value, label, aria }) => {
          const active = isActiveDigit(paint, value);
          return (
            <button
              key={value}
              type="button"
              className={`${styles.control} ${styles.controlDigit}${active ? ` ${styles.controlDigitActive}` : ""}`}
              aria-label={`${label}, ${aria}`}
              aria-pressed={active}
              onClick={() => onToggleMode(value)}
            >
              {label}
            </button>
          );
        })}
      </div>
      <Affordance paint={paint} />
    </div>
  );
}

export function ControlsSkeleton() {
  return (
    <div aria-hidden className={styles.controls}>
      <div className={styles.digits}>
        {BINAIRO_DIGITS.map(({ value, label }) => (
          <div
            key={value}
            className={`${styles.control} ${styles.controlDigit} ${styles.placeholder}`}
          >
            {label}
          </div>
        ))}
      </div>
      <span className={styles.affordance}>
        <InfoTipSkeleton />
      </span>
    </div>
  );
}
