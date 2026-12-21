import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { listExercises, type ListExercisesOutput } from "@/lib/api.gen";
import { exerciseArt } from "@/lib/exercise-art";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";
import { pickExercise } from "@/lib/workout-pick";

type Exercise = ListExercisesOutput["exercises"][number];

export default function PickExerciseScreen() {
  const insets = useSafeAreaInsets();
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");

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

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (exercises ?? []).filter(
      (e) => !q || e.name.toLowerCase().includes(q) || e.primaryMuscles.some((m) => m.toLowerCase().includes(q)),
    );
  }, [exercises, query]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        data={shown}
        keyExtractor={(e) => e.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group }}
        ListHeaderComponent={
          <View className="gap-item pb-item">
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder="Search exercises or muscles"
              accessibilityLabel="Search exercises"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
            {exercises === null ? failed ? <LoadFailed what="the exercises" onRetry={() => void load()} /> : <RowsSkeleton rows={6} /> : null}
          </View>
        }
        ListEmptyComponent={
          exercises !== null ? <Text className="py-group text-[17px] text-muted-foreground">No exercises match. Try another word.</Text> : undefined
        }
        ItemSeparatorComponent={() => <View className="ml-[68px] h-hairline bg-border" />}
        renderItem={({ item }) => {
          const art = exerciseArt(item.slug);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Add ${item.name}`}
              onPress={() => {
                pickExercise(item.id);
                router.back();
              }}
              className="min-h-[72px] flex-row items-center gap-item active:opacity-70"
            >
              {art ? (
                <Image source={art} style={{ width: 56, height: 56, borderRadius: 14 }} contentFit="cover" />
              ) : (
                <View className="h-[56px] w-[56px] rounded-[14px] bg-muted" />
              )}
              <View className="flex-1">
                <Text className="text-[17px] text-foreground">{item.name}</Text>
                <Text className="text-[13px] text-muted-foreground">{`${item.primaryMuscles.join(", ")} · ${item.equipment}`}</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}
