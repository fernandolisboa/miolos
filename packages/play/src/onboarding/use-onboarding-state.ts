"use client";

import type { OnboardingStateResponse } from "@miolos/core";
import { useEffect, useState, useSyncExternalStore } from "react";

import { useMountFetch } from "../api/use-mount-fetch";
import { hasConcludedRecord } from "../play/play-record";
import { subscribeToPlayRecords } from "../play/use-record-snapshot";
import { fetchOnboardingState, markOnboardingSeen } from "./onboarding-client";

export function useOnboardingState():
  OnboardingStateResponse | null | undefined {
  return useMountFetch(fetchOnboardingState);
}

const subscribeToNothing = () => () => {};

export function useOnboarding() {
  const state = useOnboardingState();
  const [seen, setSeen] = useState(false);
  const owed = state?.show === true && !seen;
  const played = useSyncExternalStore(
    owed ? subscribeToPlayRecords : subscribeToNothing,
    () => owed && hasConcludedRecord(),
    () => false,
  );

  useEffect(() => {
    if (played) {
      void markOnboardingSeen();
    }
  }, [played]);

  return {
    visible: owed && !played,
    dismiss: () => {
      setSeen(true);
      void markOnboardingSeen();
    },
  };
}
