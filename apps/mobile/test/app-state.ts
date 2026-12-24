import { AppState, type AppStateStatus } from "react-native";

const listeners = new Set<(state: AppStateStatus) => void>();

export function controlAppState() {
  listeners.clear();
  AppState.currentState = "active";
  return jest
    .spyOn(AppState, "addEventListener")
    .mockClear()
    .mockImplementation((_type, listener) => {
      listeners.add(listener);
      return { remove: () => void listeners.delete(listener) };
    });
}

export function changeAppState(state: AppStateStatus): void {
  AppState.currentState = state;
  for (const listener of listeners) {
    listener(state);
  }
}
