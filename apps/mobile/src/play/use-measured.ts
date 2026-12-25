import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { HostInstance, LayoutChangeEvent } from "react-native";

export interface Size {
  readonly width: number;
  readonly height: number;
}

export function useMeasured() {
  const ref = useRef<HostInstance>(null);
  const [size, setSize] = useState<Size | null>(null);

  const measured = useCallback(({ width, height }: Size) => {
    setSize((last) =>
      last?.width === width && last.height === height
        ? last
        : { width, height },
    );
  }, []);

  // onLayout alone would paint one frame with nothing in it.
  useLayoutEffect(() => {
    ref.current?.measure((_x, _y, width, height) => {
      measured({ width, height });
    });
  }, [measured]);

  const onLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      measured(layout);
    },
    [measured],
  );

  return { ref, size, onLayout };
}
