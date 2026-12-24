import { messages } from "@miolos/play/i18n";
import { BRAIN, BRAIN_LOBES, brandMarkCut } from "@miolos/ui/brand-mark";

import styles from "./brand-mark.module.css";

export function BrandMark({
  detailed = false,
  shuffling = false,
  className,
}: {
  readonly detailed?: boolean;
  readonly shuffling?: boolean;
  readonly className?: string;
}) {
  const cut = brandMarkCut(detailed);

  return (
    <svg
      aria-hidden="true"
      className={
        shuffling
          ? `${className ?? styles.mark} ${styles.shuffling}`
          : (className ?? styles.mark)
      }
      viewBox={cut.viewBox}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path className={styles.paper} d={BRAIN} />
      {cut.cells.map(({ x, y, lobe }) => (
        <rect
          key={`${String(x)}-${String(y)}`}
          className={styles[BRAIN_LOBES[lobe]!]}
          x={x}
          y={y}
          width={cut.side}
          height={cut.side}
          rx={cut.radius}
        />
      ))}
      <path className={styles.ink} d={BRAIN} strokeWidth={cut.outline} />
    </svg>
  );
}

export function Wordmark({
  detailed = false,
  className,
}: {
  readonly detailed?: boolean;
  readonly className?: string;
}) {
  return (
    <span className={className}>
      <BrandMark detailed={detailed} />
      {messages.brand.wordmark}
    </span>
  );
}
