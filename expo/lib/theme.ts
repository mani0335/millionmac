import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f5f7f2",
    foreground: "#0e140d",
    card: "#ffffff",
    cardForeground: "#0e140d",
    primary: "#3d7a00",
    primaryForeground: "#ffffff",
    secondary: "#e6ebe0",
    secondaryForeground: "#0e140d",
    muted: "#e6ebe0",
    mutedForeground: "#546052",
    destructive: "#d11a2a",
    destructiveForeground: "#ffffff",
    border: "#dde3d6",
    input: "#ebefe6",
    accent2: "#0b7e8f",
    accent3: "#b85800",
  },
  dark: {
    background: "#0a0d0b",
    foreground: "#f3f7f2",
    card: "#141916",
    cardForeground: "#f3f7f2",
    primary: "#b8f23c",
    primaryForeground: "#0d1503",
    secondary: "#1e2521",
    secondaryForeground: "#f3f7f2",
    muted: "#1e2521",
    mutedForeground: "#9ca89e",
    destructive: "#ff5a4f",
    destructiveForeground: "#1a0503",
    border: "#28312b",
    input: "#191f1b",
    accent2: "#2ed3e6",
    accent3: "#ff9a3d",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)["light"] | (typeof palette)["dark"];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
