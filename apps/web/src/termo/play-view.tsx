import { MAX_GUESSES, WORD_LENGTH } from "@miolos/games/termo";
import { formatLongDate, messages, routes } from "@miolos/play/i18n";
import { isShortcut } from "@miolos/play/play/grid-selection";
import { typedLetter } from "@miolos/play/play/typed-letter";
import type { ArchivePlayChrome } from "@miolos/play/play/types";
import type { TermoPlay } from "@miolos/play/termo/types";
import Link from "next/link";
import { useCallback, useEffect, useRef, type ReactNode } from "react";

import { Wordmark } from "../components/brand-mark";
import { accentVars } from "../play/accent";
import { BoardCard } from "../play/board-card";
import { InfoTip, InfoTipSkeleton } from "../play/info-tip";
import { PlayTitle } from "../play/play-title";
import screen from "../play/screen.module.css";
import { Board, BoardSkeleton } from "./board";
import { Keyboard, KeyboardSkeleton } from "./keyboard";
import styles from "./termo-board.module.css";

export type TermoChrome = Omit<ArchivePlayChrome, "note"> & {
  readonly note?: ArchivePlayChrome["note"];
  readonly topTag?: string;
  readonly picker?: ReactNode;
  readonly rules?: string;
  readonly pageClassName?: string;
};

const ACCENT = accentVars("termo");

const BLANK_READOUT = " ";

const ZWSP = "​";

const PAGE_KEYS = new Set(["Home", "End"]);

const INTERACTIVE_TARGET =
  'button, a[href], [role="button"], [tabindex], input, textarea, select, [contenteditable]';

const DAILY_CHROME: TermoChrome = {
  back: {
    href: routes.home,
    label: messages.play.back,
    ariaLabel: messages.play.backAria,
  },
};

function TermoHeading({
  chrome,
  date,
  progress,
}: {
  readonly chrome: TermoChrome;
  readonly date: string;
  readonly progress: string | null;
}) {
  const copy = messages.games.termo.play;

  return (
    <>
      <header className={screen.topBar}>
        <Link
          className={screen.back}
          href={chrome.back.href}
          aria-label={chrome.back.ariaLabel}
        >
          {chrome.back.label}
        </Link>
        <Wordmark className={screen.wordmark} />
        {chrome.picker ?? (
          <span className={screen.barKicker}>
            {messages.games.termo.kicker}
          </span>
        )}
        <span className={screen.topDate}>
          {chrome.topTag ?? formatLongDate(date)}
        </span>
        {progress === null ? (
          <span aria-hidden className={screen.progressBar}>
            {BLANK_READOUT}
          </span>
        ) : (
          <span className={screen.progressBar}>{progress}</span>
        )}
      </header>

      <PlayTitle
        kicker={messages.games.termo.kicker}
        title={copy.title}
        rules={chrome.rules ?? copy.rules}
        note={chrome.note ?? null}
        inert={progress === null}
      />
    </>
  );
}

export type TermoPageState =
  | { readonly kind: "skeleton" }
  | {
      readonly kind: "playing";
      readonly used: number;
      readonly announcement: string;
    };

export function TermoPage({
  chrome,
  date,
  state,
  maxGuesses = MAX_GUESSES,
  children,
}: {
  readonly chrome: TermoChrome;
  readonly date: string;
  readonly state: TermoPageState;
  readonly maxGuesses?: number;
  readonly children: ReactNode;
}) {
  const copy = messages.games.termo.play;
  const playing = state.kind === "playing" ? state : null;
  const skeleton = playing === null;

  return (
    <main
      className={[screen.page, styles.pageTermo, chrome.pageClassName]
        .filter(Boolean)
        .join(" ")}
      style={ACCENT}
      data-play-state={state.kind}
    >
      <TermoHeading
        chrome={chrome}
        date={date}
        progress={
          playing === null ? null : copy.progressShort(playing.used, maxGuesses)
        }
      />

      <div
        aria-hidden={skeleton ? true : undefined}
        className={screen.statsCard}
      >
        <div
          aria-hidden={skeleton ? undefined : true}
          className={screen.tape}
        />
        <div className={screen.statRow}>
          <span className={screen.statLabel}>
            {messages.play.progressLabel}
          </span>
          <span className={screen.progressCard}>
            {playing === null
              ? BLANK_READOUT
              : copy.progressLong(playing.used, maxGuesses)}
          </span>
        </div>
      </div>

      <section className={screen.board}>
        {playing === null ? (
          <>
            <BoardCard placeholder>
              <BoardSkeleton />
            </BoardCard>

            <div aria-hidden className={styles.noticeRow}>
              <p className={styles.notice}>{BLANK_READOUT}</p>
            </div>

            <KeyboardSkeleton />

            <span className={styles.affordance}>
              <InfoTipSkeleton />
            </span>
          </>
        ) : (
          <>
            {children}

            <span className={styles.affordance}>
              <InfoTip text={copy.keyboard.affordance} align="center" />
            </span>

            <p role="status" className={styles.announcer}>
              {playing.announcement}
            </p>
          </>
        )}
      </section>
    </main>
  );
}

export function TermoNotice({
  notice,
  nonce,
  children,
}: {
  readonly notice: string | null;
  readonly nonce: number;
  readonly children?: ReactNode;
}) {
  return (
    <div className={styles.noticeRow}>
      <p role="status" className={styles.notice}>
        {notice ?? BLANK_READOUT}

        <span className={styles.nonce}>{ZWSP.repeat(nonce % 2)}</span>
      </p>

      {children}
    </div>
  );
}

interface TermoKeys extends Pick<
  TermoPlay,
  "type" | "erase" | "select" | "submit"
> {
  readonly live: boolean;
  readonly cursor: number;
}

export function useTermoKeys(keys: TermoKeys): (key: string) => boolean {
  const keysRef = useRef(keys);
  useEffect(() => {
    keysRef.current = keys;
  });

  const onKey = useCallback((key: string) => {
    const current = keysRef.current;
    return current.live && pressKey(key, current);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isShortcut(event)) {
        return;
      }
      if (
        event.target instanceof Element &&
        event.target.closest(INTERACTIVE_TARGET) !== null
      ) {
        return;
      }
      if (PAGE_KEYS.has(event.key)) {
        return;
      }
      if (onKey(event.key) && event.key === "Backspace") {
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onKey]);

  return onKey;
}

export function PlayView({
  play,
  chrome = DAILY_CHROME,
}: {
  readonly play: TermoPlay;
  readonly chrome?: TermoChrome;
}) {
  return (
    <ClassicTermo
      play={play.state.hydrated ? play : null}
      date={play.state.date}
      chrome={chrome}
    />
  );
}

export function ClassicTermo({
  play,
  date,
  chrome,
}: {
  readonly play: TermoPlay | null;
  readonly date: string;
  readonly chrome: TermoChrome;
}) {
  return (
    <TermoPage
      chrome={chrome}
      date={date}
      state={
        play === null
          ? { kind: "skeleton" }
          : {
              kind: "playing",
              used: play.used,
              announcement: play.state.announcement,
            }
      }
    >
      {play === null ? null : <ClassicBoard play={play} />}
    </TermoPage>
  );
}

function ClassicBoard({ play }: { readonly play: TermoPlay }) {
  const { state } = play;
  const activeKeyRef = useRef<HTMLButtonElement | null>(null);
  const onKey = useTermoKeys({
    ...play,
    live: state.status === "playing",
    cursor: state.cursor,
  });

  return (
    <>
      <BoardCard>
        <Board
          guesses={state.guesses}
          activeRow={play.activeRow}
          heldRow={play.heldRow}
          draft={state.draft}
          cursor={state.cursor}
          pending={state.pending}
          onSelect={play.select}
          onKey={onKey}
        />
      </BoardCard>

      <TermoNotice notice={state.notice} nonce={state.noticeNonce}>
        {state.held ? (
          <button
            type="button"
            className={styles.noticeRetry}

            onClick={(event) => {
              play.retry();
              if (event.detail === 0) {
                activeKeyRef.current?.focus();
              }
            }}
          >
            {messages.games.termo.play.retry}
          </button>
        ) : null}
      </TermoNotice>

      <Keyboard
        state={play.keyboardState}
        onLetter={play.type}
        onEnter={play.submit}
        onErase={play.erase}
        activeKeyRef={activeKeyRef}
      />
    </>
  );
}

function pressKey(key: string, keys: TermoKeys): boolean {
  const { cursor } = keys;
  switch (key) {
    case "Enter":
      keys.submit();
      return true;
    case "Backspace":
    case "Delete":
      keys.erase();
      return true;
    case "ArrowLeft":
      keys.select(cursor - 1);
      return true;
    case "ArrowRight":
      keys.select(cursor + 1);
      return true;
    case "Home":
      keys.select(0);
      return true;
    case "End":
      keys.select(WORD_LENGTH - 1);
      return true;
  }
  const letter = typedLetter(key);
  if (letter === null) {
    return false;
  }
  keys.type(letter);
  return true;
}
