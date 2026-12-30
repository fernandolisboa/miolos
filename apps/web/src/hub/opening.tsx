"use client";

import { messages } from "@miolos/play/i18n";
import { useLinkStatus } from "next/link";
import { createContext, useContext } from "react";
import { createPortal } from "react-dom";

const OPENING_TEXT = messages.freePlay.generating;

export const Announcer = createContext<HTMLElement | null>(null);

// A child of the tapped link; the words go to a region outside it, so the
// link's name does not change.
export function OpeningMark() {
  const { pending } = useLinkStatus();
  const announcer = useContext(Announcer);
  return pending ? (
    <>
      <span hidden data-opening />
      {announcer !== null && createPortal(OPENING_TEXT, announcer)}
    </>
  ) : null;
}
