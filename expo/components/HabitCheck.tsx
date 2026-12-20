import { SymbolView } from "expo-symbols";
import { useEffect } from "react";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from "react-native-reanimated";

import { tempo, useReduceMotion } from "@/lib/motion";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type State = "pending" | "in_progress" | "completed" | "skipped";

/** The round tick at the start of a habit row. It fills with the habit's colour and settles with a small spring when done. */
export function HabitCheck({
  state,
  color,
  progress = 0,
  label,
  onPress,
}: {
  state: State;
  color: string;
  /** 0..1 for a habit that is part-way through. */
  progress?: number;
  label: string;
  onPress: () => void;
}) {
  const theme = useThemeColors();
  const reduce = useReduceMotion();
  const scale = useSharedValue(1);
  const done = state === "completed";

  useEffect(() => {
    if (!done || reduce) return;
    scale.value = withSequence(
      withSpring(1.18, { dampingRatio: 1, duration: tempo.press / 2 }),
      withSpring(1, { dampingRatio: 0.8, duration: tempo.press }),
    );
  }, [done, reduce, scale]);

  const settle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-70"
    >
      <Animated.View
        style={[
          {
            width: 30,
            height: 30,
            borderRadius: 15,
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            borderWidth: done ? 0 : 2,
            borderColor: state === "skipped" ? theme.border : color,
            backgroundColor: done ? color : "transparent",
          },
          settle,
        ]}
      >
        {state === "in_progress" ? (
          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: `${Math.round(Math.min(1, Math.max(0.12, progress)) * 100)}%`,
              backgroundColor: color,
              opacity: 0.45,
            }}
          />
        ) : null}
        {done ? <SymbolView {...symbolProps("checkmark")} size={18} tintColor={theme.background} /> : null}
        {state === "skipped" ? <SymbolView {...symbolProps("minus")} size={16} tintColor={theme.mutedForeground} /> : null}
      </Animated.View>
    </Pressable>
  );
}
