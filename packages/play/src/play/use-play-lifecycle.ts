import type { Game } from "@miolos/core";
import { useEffect, useLayoutEffect, useRef } from "react";

import { platform } from "../platform";
import { postPuzzleStarted } from "../telemetry/client";
import { prunePlayRecords, type PlayRecord } from "./play-record";
import { followStoredRecord, type RecordFollower } from "./stored-record";
import { flushPendingCompletions, startCompletionSync } from "./sync";
import type { LifecycleAction, PlayCore } from "./types";

export function isClosedAndFrozen(state: PlayCore): boolean {
  return state.status !== "playing" && state.timer.runningSince === null;
}

export interface PlayLifecycle<S extends PlayCore> {
  readonly game: Game;
  readonly state: S;

  readonly reduce: (state: S, action: LifecycleAction) => S;
  readonly dispatch: (action: LifecycleAction) => void;

  readonly buildRecord: (state: S, now: number, closed: boolean) => PlayRecord;

  readonly persistDeps: readonly unknown[];

  readonly remotelyClaimed?: boolean;
}

export function usePlayLifecycle<S extends PlayCore>({
  game,
  state,
  reduce,
  dispatch,
  buildRecord,
  persistDeps,
  remotelyClaimed = false,
}: PlayLifecycle<S>): void {
  const stateRef = useRef(state);
  // A layout effect: another tab's write can land before passive effects run.
  useLayoutEffect(() => {
    stateRef.current = state;
  });

  const buildRef = useRef(buildRecord);
  const reduceRef = useRef(reduce);
  const claimedNow = useRef(remotelyClaimed);
  useEffect(() => {
    claimedNow.current = remotelyClaimed;
    buildRef.current = buildRecord;
    reduceRef.current = reduce;
  });

  const followerRef = useRef<RecordFollower>(undefined);
  const queued = useRef(false);

  const { date, timer, status, hydrated } = state;

  const closedAndFrozen = isClosedAndFrozen(state);

  useEffect(() => {
    const follower = followStoredRecord({
      game,
      date,
      dispatch,
      current: () => stateRef.current,
      claimed: () => claimedNow.current,
    });
    followerRef.current = follower;

    const record = follower.open();
    dispatch({ type: "restore", record, now: Date.now() });

    prunePlayRecords(date);

    const stopSync = startCompletionSync();

    if (record === undefined && !claimedNow.current) {
      postPuzzleStarted(game, date);
    }

    if (record?.concluded === true) {
      return stopSync;
    }

    const { lifecycle } = platform();
    const onVisibility = () => {
      if (lifecycle.isVisible()) {
        follower.follow();
      } else {
        dispatch({ type: "pause", now: Date.now() });
      }
    };
    const onHide = () => {
      const now = Date.now();
      const state = stateRef.current;
      dispatch({ type: "pause", now });
      if (follower.isBehind(state)) {
        return;
      }
      const paused = reduceRef.current(state, { type: "pause", now });
      stateRef.current = paused;
      if (paused.hydrated && paused.status === "playing") {
        follower.save(paused, buildRef.current(paused, now, false));
      }
    };

    const stopVisibility = lifecycle.listen("visibility", onVisibility);
    const stopHide = lifecycle.listen("hide", onHide);
    const stopShow = lifecycle.listen("show", follower.follow);
    const stopStorage = platform().storage.onExternalChange(follower.follow);
    follower.follow();

    return () => {
      stopVisibility();
      stopHide();
      stopShow();
      stopStorage();
      stopSync();
    };
  }, [game, date, dispatch]);

  useEffect(() => {
    if (!hydrated || status !== "playing") {
      return;
    }
    const interval = setInterval(
      () => dispatch({ type: "tick", now: Date.now() }),
      1000,
    );
    return () => clearInterval(interval);
  }, [hydrated, status, dispatch]);

  useEffect(() => {
    if (
      (status !== "playing" || remotelyClaimed) &&
      timer.runningSince !== null
    ) {
      dispatch({ type: "pause", now: Date.now() });
    }
  }, [status, timer, remotelyClaimed, dispatch]);

  useEffect(() => {
    if (!hydrated || status !== "playing") {
      return;
    }
    const record = buildRef.current(state, Date.now(), false);
    followerRef.current?.save(state, record);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `state` is depended on THROUGH `persistDeps`, never directly: `tick` returns a new state object every second while `timer` and the caller's slice keep their identities, so `[state]` would write a readPlayRecord + Zod parse + JSON.stringify + setItem cycle once a second, forever (T-WEB-S33). The spread is that contract, and it is the reason `persistDeps` is a named input rather than a comment.
  }, [game, hydrated, status, date, timer, ...persistDeps]);

  useEffect(() => {
    if (!closedAndFrozen || queued.current) {
      return;
    }
    const completion = followerRef.current?.conclude(
      buildRef.current(state, Date.now(), true),
    );
    if (completion !== undefined) {
      queued.current = true;
      void flushPendingCompletions(completion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- same contract as the persist effect above, and `queued` masks a re-fire either way.
  }, [game, closedAndFrozen, date, ...persistDeps]);
}
