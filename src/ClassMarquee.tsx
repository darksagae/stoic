import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
const TILE = 102;
const PORTRAIT_CLASSES = [
  "Baby",
  "Middle",
  "Top",
  ...Array.from({ length: 7 }, (_, i) => `Primary ${i + 1}`),
  ...Array.from({ length: 6 }, (_, i) => `Senior ${i + 1}`),
  "University",
];
function shuffled<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export default function ClassMarquee({
  classes,
  selected,
  onSelect,
  compact = false,
}: {
  compact?: boolean;
  classes: string[];
  selected: string;
  onSelect: (label: string) => void;
}) {
  const [order] = useState(() =>
    shuffled(classes.filter((c) => c !== "All classes")),
  );
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(AppState.currentState === "active");
  const [reduce, setReduce] = useState(true);
  const [screenReader, setScreenReader] = useState(false);
  const [width, setWidth] = useState(390);
  const translate = useRef(new Animated.Value(0)).current;
  const period = order.length * TILE;
  const staticMode = reduce || screenReader;
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReduce(value);
    });
    // React Native Web reports true unconditionally, so only query native readers.
    if (Platform.OS !== "web")
      AccessibilityInfo.isScreenReaderEnabled().then((value) => {
        if (mounted) setScreenReader(value);
      });
    const motion = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduce,
    );
    const reader = AccessibilityInfo.addEventListener(
      "screenReaderChanged",
      setScreenReader,
    );
    const app = AppState.addEventListener("change", (state) =>
      setActive(state === "active"),
    );
    return () => {
      mounted = false;
      motion.remove();
      reader.remove();
      app.remove();
    };
  }, []);
  useEffect(() => {
    if (paused || !active || staticMode || period === 0) {
      translate.stopAnimation();
      return;
    }
    let cancelled = false;
    let animation: Animated.CompositeAnimation | undefined;
    translate.stopAnimation((value) => {
      if (cancelled) return;
      const start = -(Math.abs(value) % period);
      translate.setValue(start);
      const timing = (toValue: number, duration: number) =>
        Animated.timing(translate, {
          toValue,
          duration,
          easing: Easing.linear,
          useNativeDriver: Platform.OS !== "web",
          isInteraction: false,
        });
      animation = Animated.sequence([
        timing(-period, Math.max(1, ((period + start) / 30) * 1000)),
        Animated.loop(
          Animated.sequence([
            timing(0, 0),
            timing(-period, (period / 30) * 1000),
          ]),
          { iterations: -1, resetBeforeIteration: false },
        ),
      ]);
      animation.start();
    });
    return () => {
      cancelled = true;
      animation?.stop();
      translate.stopAnimation();
    };
  }, [paused, active, staticMode, period, translate]);
  function group(copy: number) {
    return (
      <View
        key={copy}
        style={styles.group}
        accessibilityElementsHidden={copy > 0}
        importantForAccessibility={copy > 0 ? "no-hide-descendants" : "auto"}
      >
        {order.map((label) => {
          const index = PORTRAIT_CLASSES.indexOf(label);
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={`Open ${label} library`}
              accessibilityState={{ selected: label === selected }}
              onPress={() => onSelect(label)}
              style={styles.tile}
            >
              <View
                style={[
                  styles.portrait,
                  compact && { width: 56, height: 56, borderRadius: 28 },
                  label === selected && styles.selected,
                ]}
              >
                {index === 16 ? (
                  <Image
                    source={require("../assets/university-graduate.png")}
                    style={styles.graduate}
                  />
                ) : (
                  <Image
                    accessible={false}
                    source={require("../assets/student-portraits.png")}
                    style={{
                      position: "absolute",
                      width: "400%",
                      height: "400%",
                      left: `-${(index % 4) * 100}%`,
                      top: `-${Math.floor(index / 4) * 100}%`,
                    }}
                  />
                )}
              </View>
              <Text style={[styles.label, compact && { fontSize: 11 }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }
  return (
    <View style={[styles.section, compact && { marginBottom: 12 }]}>
      <View style={styles.heading}>
        <Text style={[styles.title, compact && { fontSize: 15 }]}>
          Find your class
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Show all classes' books"
          onPress={() => onSelect("All classes")}
          style={styles.control}
        >
          <Text style={styles.controlText}>All books</Text>
        </Pressable>
      </View>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[styles.viewport, compact && { height: 92 }]}
      >
        {staticMode ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {group(0)}
          </ScrollView>
        ) : (
          <Animated.View
            style={[
              styles.track,
              {
                width: period * Math.max(2, Math.ceil(width / period) + 1),
                transform: [{ translateX: translate }],
              },
            ]}
          >
            {Array.from(
              { length: Math.max(2, Math.ceil(width / period) + 1) },
              (_, i) => group(i),
            )}
          </Animated.View>
        )}
      </View>
      {!staticMode && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setPaused((p) => !p)}
          style={[
            styles.control,
            { alignSelf: "flex-end" },
            compact && { minHeight: 24 },
          ]}
        >
          <Text style={styles.controlText}>
            {paused ? "Play classes" : "Pause classes"}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  section: { marginBottom: 20 },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: { color: "white", fontSize: 20, fontWeight: "700" },
  viewport: { overflow: "hidden", height: 116 },
  track: { flexDirection: "row" },
  group: { flexDirection: "row" },
  tile: { width: TILE, alignItems: "center", paddingVertical: 4 },
  portrait: {
    width: 78,
    height: 78,
    borderRadius: 39,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: "#252525",
  },
  selected: { borderColor: "#ff3918" },
  graduate: { width: "100%", height: "100%", resizeMode: "cover" },
  label: { color: "#eee", fontSize: 13, marginTop: 8 },
  control: { minHeight: 44, paddingHorizontal: 10, justifyContent: "center" },
  controlText: { color: "#bbb", fontSize: 13 },
});
