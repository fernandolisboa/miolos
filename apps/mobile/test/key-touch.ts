import { act } from "@testing-library/react-native";
import { State } from "react-native-gesture-handler";
import { getByGestureTestId } from "react-native-gesture-handler/jest-utils";

// `fireGestureHandler` finishes every tap it is given, so a failed one is sent raw.
export function touchKey(id: string, ...states: State[]) {
  const gesture = getByGestureTestId(`key-${id}`);
  if (!("detectorCallbacks" in gesture)) {
    throw new Error(`key-${id} is not a hook gesture`);
  }
  return act(() => {
    states.reduce((oldState, state) => {
      gesture.detectorCallbacks.jsEventHandler?.({
        nativeEvent: {
          handlerTag: gesture.handlerTag,
          state,
          oldState,
          handlerData: {},
        },
      });
      return state;
    }, State.UNDETERMINED);
  });
}

export async function typeKeys(letters: readonly string[]) {
  for (const letter of letters) {
    await touchKey(letter, State.BEGAN, State.ACTIVE, State.END);
  }
}
