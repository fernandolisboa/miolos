import { useState } from "react";

export function useSawPlay(playing: boolean): boolean {
  const [saw, setSaw] = useState(playing);
  if (playing && !saw) {
    setSaw(true);
  }
  return saw;
}
