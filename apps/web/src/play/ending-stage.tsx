"use client";

import { useEndingGlow, waveDelays } from "@miolos/play/play/ending";
import type { Point } from "@miolos/play/play/point";
import { useLayoutEffect, useRef, type ReactNode } from "react";

import styles from "./ending-stage.module.css";

const SAFETY_MS = 3000;
const CELLS = "[data-cell-index]:not([data-block])";

export function EndingStage({
  over,
  won,
  ending,
  children,
}: {
  readonly over: boolean;
  readonly won: boolean;
  readonly ending: () => ReactNode;
  readonly children: ReactNode;
}) {
  const { glowing, finish } = useEndingGlow({
    over,
    won,
    motion: over && motionAllowed(),
  });
  const frameRef = useRef<HTMLDivElement>(null);
  const lastCell = useRef<string | null>(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!glowing || frame === null) {
      return;
    }
    const farthest = spreadGlow(frame, lastCell.current);
    farthest?.addEventListener("animationend", finish);
    const timer = setTimeout(finish, farthest ? SAFETY_MS : 0);
    return () => {
      clearTimeout(timer);
      farthest?.removeEventListener("animationend", finish);
    };
  }, [glowing, finish]);

  if (over && !glowing) {
    return ending();
  }

  const remember = (cell: Element | null | undefined) => {
    const index = (
      cell?.closest(CELLS) ??
      frameRef.current?.querySelector(`${CELLS}[tabindex="0"]`)
    )?.getAttribute("data-cell-index");
    if (typeof index === "string") {
      lastCell.current = index;
    }
  };

  return (
    <div
      ref={frameRef}
      className={glowing ? `${styles.frame} ${styles.glow}` : styles.frame}
      inert={glowing}
      onPointerDownCapture={(event) => {
        remember(event.target as Element);
      }}
      onPointerMoveCapture={(event) => {
        if (event.buttons !== 0 && "elementFromPoint" in document) {
          remember(document.elementFromPoint(event.clientX, event.clientY));
        }
      }}
      onKeyDownCapture={() => {
        remember(null);
      }}
    >
      {children}
    </div>
  );
}

function motionAllowed(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function spreadGlow(frame: Element, last: string | null): HTMLElement | null {
  const cells = Array.from(frame.querySelectorAll<HTMLElement>(CELLS));
  const origin =
    frame.querySelector("[data-wave-origin]") ??
    (last === null ? null : frame.querySelector(`[data-cell-index="${last}"]`));
  const delays = waveDelays(
    cells.map(centreOf),
    origin === null ? null : centreOf(origin),
  );
  cells.forEach((cell, index) => {
    cell.style.setProperty("--wave-delay", `${String(delays[index])}ms`);
  });
  return cells[delays.lastIndexOf(Math.max(...delays))] ?? null;
}

function centreOf(element: Element): Point {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}
