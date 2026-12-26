import { radii } from "@miolos/ui/tokens";
import { View } from "react-native";

export function Tape({
  color,
  rotate,
  side,
}: {
  readonly color: string;
  readonly rotate: string;
  readonly side: { readonly left: number } | { readonly right: number };
}) {
  return (
    <View
      testID="tape"
      aria-hidden
      style={{
        position: "absolute",
        top: -10,
        ...side,
        width: 58,
        height: 19,
        borderRadius: radii.tape,
        backgroundColor: color,
        transform: [{ rotate }],
      }}
    />
  );
}
