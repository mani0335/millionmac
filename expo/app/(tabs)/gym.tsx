import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChoiceChip } from "@/components/ChoiceChip";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { LoadFailed } from "@/components/ScreenStates";
import { Text } from "@/components/ui/Text";
import { listExercises, type ListExercisesOutput } from "@/lib/api.gen";
import { exerciseArt } from "@/lib/exercise-art";
import { readable, READABLE_WIDTH } from "@/lib/layout";
import { difficultyLabel, EXERCISE_CATEGORIES, useLifeColors } from "@/lib/lifeos";
import { hairline, space, useAppColorScheme } from "@/lib/theme";
import { useWindowDimensions } from "react-native";

type Exercise = ListExercisesOutput["exercises"][number];

export default function GymScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const life = useLifeColors();
  const dark = useAppColorScheme() === "dark";
  const { width: windowWidth } = useWindowDimensions();
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [category, setCategory] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setExercises((await listExercises()).exercises);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const shown = useMemo(
    () => (exercises ?? []).filter((e) => !category || e.category === category),
    [exercises, category],
  );

  // Two columns on a phone, more on a wide screen, inside the readable column.
  const inner = Math.min(windowWidth, READABLE_WIDTH) - space.margin * 2;
  const columns = Math.max(2, Math.floor((inner + space.item) / (170 + space.item)));
  const cardWidth = (inner - space.item * (columns - 1)) / columns;
  const edge = dark ? "rgba(255,255,255,0.10)" : "rgba(10,20,40,0.10)";

  const header = (
    <View className="pb-inset">
      <Text accessibilityRole="header" className="text-[28px] font-bold text-foreground">
        Gym
      </Text>
      <Text className="text-[15px] text-muted-foreground">Tap an exercise for the muscles it works and how to do it.</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mt-inset"
        style={{ marginHorizontal: -space.margin }}
        contentContainerStyle={{ gap: space.stack, paddingHorizontal: space.margin }}
      >
        <ChoiceChip label="All" selected={category === null} onPress={() => setCategory(null)} />
        {EXERCISE_CATEGORIES.map((c) => (
          <ChoiceChip key={c.value} label={c.label} selected={category === c.value} onPress={() => setCategory(c.value)} />
        ))}
      </ScrollView>
      {exercises === null ? (
        failed ? (
          <LoadFailed what="the exercises" onRetry={() => void load()} />
        ) : (
          <View className="mt-inset flex-row flex-wrap" style={{ gap: space.item }} accessibilityLabel="Loading">
            {Array.from({ length: 6 }, (_, i) => (
              <View key={i} style={{ width: cardWidth }} className="gap-stack">
                <View className="rounded-[18px] bg-muted" style={{ width: cardWidth, height: cardWidth }} />
                <View className="h-[14px] w-2/3 rounded-full bg-muted" />
                <View className="h-[10px] w-1/2 rounded-full bg-muted" />
              </View>
            ))}
          </View>
        )
      ) : null}
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        key={columns}
        data={shown}
        numColumns={columns}
        keyExtractor={(e) => e.id}
        contentInsetAdjustmentBehavior="automatic"
        columnWrapperStyle={{ gap: space.item }}
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
          paddingBottom: clearance + space.group,
          gap: space.margin,
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          exercises !== null ? (
            <Text className="text-[17px] text-muted-foreground">No exercises in this group yet.</Text>
          ) : undefined
        }
        renderItem={({ item }) => {
          const art = exerciseArt(item.slug);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.name}. ${item.primaryMuscles.join(", ")}. ${difficultyLabel(item.difficulty)}`}
              onPress={() => router.push({ pathname: "/exercises/[id]", params: { id: item.id } })}
              style={{ width: cardWidth }}
              className="active:opacity-80"
            >
              <View
                className="overflow-hidden rounded-[18px] bg-muted"
                style={{ width: cardWidth, height: cardWidth, borderWidth: hairline, borderColor: edge }}
              >
                {art ? <Image source={art} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : null}
                <View className="absolute bottom-[8px] left-[8px] rounded-full px-[10px] py-[4px]" style={{ backgroundColor: "rgba(8,12,22,0.72)" }}>
                  <Text className="text-[13px] font-semibold" style={{ color: "#ffffff" }}>
                    {difficultyLabel(item.difficulty)}
                  </Text>
                </View>
              </View>
              <Text className="mt-stack text-[17px] font-semibold text-foreground" numberOfLines={2}>
                {item.name}
              </Text>
              <Text className="text-[13px] font-semibold" style={{ color: life.hue("violet") }} numberOfLines={1}>
                {item.primaryMuscles.join(", ")}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
