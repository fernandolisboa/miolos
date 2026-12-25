import { AppState, type AppStateStatus } from "react-native";

export const isVisible = (): boolean => AppState.currentState === "active";

export function onAppState(
  wanted: (state: AppStateStatus) => boolean,
  listener: () => void,
): () => void {
  const subscription = AppState.addEventListener("change", (state) => {
    if (wanted(state)) {
      listener();
    }
  });
  return () => {
    subscription.remove();
  };
}
