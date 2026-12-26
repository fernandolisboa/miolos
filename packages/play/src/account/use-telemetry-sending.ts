import { useState } from "react";

import { useMountFetch } from "../api/use-mount-fetch";
import { fetchTelemetrySending, setTelemetrySending } from "./telemetry-client";

export function useTelemetrySending() {
  const fetched = useMountFetch(fetchTelemetrySending);
  const [current, setCurrent] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggle(next: boolean): Promise<void> {
    setBusy(true);
    setFailed(false);
    const answer = await setTelemetrySending(next);
    setFailed(answer === undefined);
    const settled = answer ?? (await fetchTelemetrySending());
    if (settled !== undefined) {
      setCurrent(settled);
    }
    setBusy(false);
  }

  return { sending: current ?? fetched, busy, failed, toggle };
}
