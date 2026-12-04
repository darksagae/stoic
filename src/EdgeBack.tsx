import React, { useMemo, useRef } from "react";
import { Animated, PanResponder, Platform, View } from "react-native";

// Claim only horizontal swipes starting at the iPhone's left edge. Shelves,
// chapter scrolling and page controls keep their normal touch handling.
export default function EdgeBack({ children, onBack }: {
  children: React.ReactNode;
  onBack: () => void;
}) {
  const back = useRef(onBack);
  back.current = onBack;
  const offset = useRef(new Animated.Value(0)).current;
  const responder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) =>
      Platform.OS === "ios" && g.x0 <= 28 && g.dx > 10 &&
      Math.abs(g.dx) > Math.abs(g.dy) * 1.5 && g.numberActiveTouches === 1,
    onPanResponderMove: (_, g) => offset.setValue(Math.max(0, g.dx)),
    onPanResponderRelease: (_, g) => {
      offset.setValue(0);
      if (g.dx >= 80 || (g.dx >= 28 && g.vx >= 0.5)) back.current();
    },
    onPanResponderTerminate: () => offset.setValue(0),
    onPanResponderTerminationRequest: () => false,
  }), [offset]);
  if (Platform.OS !== "ios") return <View style={{ flex: 1 }}>{children}</View>;
  return <Animated.View
    style={{ flex: 1, transform: [{ translateX: offset }] }}
    onAccessibilityEscape={() => back.current()}
    {...responder.panHandlers}
  >{children}</Animated.View>;
}
