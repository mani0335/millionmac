import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedProps, useSharedValue, withSpring } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { tempo, useReduceMotion } from "@/lib/motion";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface ActivityRing {
  /** 0..1, or null when there is nothing to measure yet: the ring then shows only its track. */
  progress: number | null;
  color: string;
}

/** Concentric progress rings, outermost first, each with a soft glow under its arc. */
export function ActivityRings({
  rings,
  size = 148,
  stroke = 13,
  gap = 5,
  accessibilityLabel,
  children,
}: {
  rings: ActivityRing[];
  size?: number;
  stroke?: number;
  gap?: number;
  accessibilityLabel: string;
  children?: ReactNode;
}) {
  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Svg width={size} height={size} style={styles.fromTop}>
        {rings.map((ring, i) => (
          <Ring
            key={i}
            mid={size / 2}
            r={(size - stroke) / 2 - 3 - i * (stroke + gap)}
            stroke={stroke}
            color={ring.color}
            progress={ring.progress ?? 0}
          />
        ))}
      </Svg>
      <View pointerEvents="none" style={styles.center}>
        {children}
      </View>
    </View>
  );
}

function Ring({ mid, r, stroke, color, progress }: { mid: number; r: number; stroke: number; color: string; progress: number }) {
  const reduce = useReduceMotion();
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const around = 2 * Math.PI * r;
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.value = reduce ? p : withSpring(p, { dampingRatio: 1, duration: tempo.screen });
  }, [p, reduce, shown]);

  // A dash of no length still draws its round cap, so an arc that has not started is hidden.
  const arc = useAnimatedProps(() => ({
    strokeDashoffset: around * (1 - shown.value),
    opacity: shown.value > 0 ? 1 : 0,
  }));
  const glow = useAnimatedProps(() => ({
    strokeDashoffset: around * (1 - shown.value),
    opacity: shown.value > 0 ? 0.2 : 0,
  }));
  const shape = { cx: mid, cy: mid, r, fill: "none", strokeLinecap: "round", strokeDasharray: `${around} ${around}` } as const;

  return (
    <>
      <Circle cx={mid} cy={mid} r={r} fill="none" stroke={color} strokeOpacity={0.16} strokeWidth={stroke} />
      <AnimatedCircle {...shape} stroke={color} strokeWidth={stroke + 6} animatedProps={glow} />
      <AnimatedCircle {...shape} stroke={color} strokeWidth={stroke} animatedProps={arc} />
    </>
  );
}

const styles = StyleSheet.create({
  // A circle's stroke starts at three o'clock; a quarter turn back starts the rings at the top.
  fromTop: { transform: [{ rotate: "-90deg" }] },
  center: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
});
