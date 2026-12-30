"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import styles from "./minefield.module.css";

interface Cut {
  readonly left: boolean;
  readonly right: boolean;
  readonly top: number;
  readonly height: number;
}

const WHOLE: Cut = { left: false, right: false, top: 0, height: 0 };

export function EdgeCue({ children }: { readonly children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [cut, setCut] = useState(WHOLE);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const card = root?.querySelector<HTMLElement>("[data-board-card]");
    const well = card?.parentElement;
    if (!root || !card || !well) {
      return;
    }
    const measure = () => {
      const seen = well.getBoundingClientRect();
      const whole = card.getBoundingClientRect();
      const next: Cut = {
        left: seen.left - whole.left > 1,
        right: whole.right - seen.right > 1,
        top: whole.top - root.getBoundingClientRect().top,
        height: whole.height,
      };
      setCut((last) =>
        last.left === next.left &&
        last.right === next.right &&
        last.top === next.top &&
        last.height === next.height
          ? last
          : next,
      );
    };
    measure();
    well.addEventListener("scroll", measure, { passive: true });
    const sizes =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    sizes?.observe(well);
    sizes?.observe(card);
    return () => {
      well.removeEventListener("scroll", measure);
      sizes?.disconnect();
    };
  }, []);

  const band = { top: cut.top, height: cut.height };
  return (
    <div ref={rootRef} className={styles.edges}>
      {children}
      {cut.left && (
        <span
          aria-hidden
          data-edge="left"
          className={styles.edge}
          style={band}
        />
      )}
      {cut.right && (
        <span
          aria-hidden
          data-edge="right"
          className={styles.edge}
          style={band}
        />
      )}
    </div>
  );
}
