"use client";

import type { OnboardingStateResponse } from "@miolos/core";
import { useState } from "react";

import { useMountFetch } from "../api/use-mount-fetch";
import { fetchOnboardingState, markOnboardingSeen } from "./onboarding-client";

export function useOnboardingState():
  OnboardingStateResponse | null | undefined {
  return useMountFetch(fetchOnboardingState);
}

export function useOnboarding() {
  const state = useOnboardingState();
  const [seen, setSeen] = useState(false);

  return {
    visible: state?.show === true && !seen,
    dismiss: () => {
      setSeen(true);
      void markOnboardingSeen();
    },
  };
}
