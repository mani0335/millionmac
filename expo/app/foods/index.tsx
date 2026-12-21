import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChoiceChip } from "@/components/ChoiceChip";
import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { getProfile, listFoods, type ListFoodsOutput } from "@/lib/api.gen";
import { foodPhoto } from "@/lib/food-photos";
import { readable } from "@/lib/layout";
import { fitsDiet, FOOD_GROUPS, formatAmount, formatKcal, MEAL_KINDS } from "@/lib/lifeos";
import { space } from "@/lib/theme";

type Food = ListFoodsOutput["foods"][number];

export default function FoodLibraryScreen() {
  const { meal, kind: givenKind } = useLocalSearchParams<{ meal?: string; kind?: string }>();
  const insets = useSafeAreaInsets();
  const [foods, setFoods] = useState<Food[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(() => (MEAL_KINDS.some((k) => k.value === givenKind) ? (givenKind ?? null) : null));
  const [diet, setDiet] = useState<string | null>(null);
  const [onlyMyDiet, setOnlyMyDiet] = useState(true);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [list, profile] = await Promise.all([listFoods(), getProfile().catch(() => null)]);
      setFoods(list.foods);
      setDiet(profile?.dietPreference ?? null);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const restrictive = diet === "vegan" || diet === "vegetarian";
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (foods ?? []).filter(
      (f) =>
        (!q || f.name.toLowerCase().includes(q)) &&
        (!group || f.group === group) &&
        (!kind || f.suits.some((k) => k === kind)) &&
        (!restrictive || !onlyMyDiet || fitsDiet(f.diet, diet)),
    );
  }, [foods, query, group, kind, diet, restrictive, onlyMyDiet]);

  const header = (
    <View className="gap-item pb-item">
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder="Search foods"
        accessibilityLabel="Search foods"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: space.stack }}>
        <ChoiceChip label="Any meal" selected={kind === null} onPress={() => setKind(null)} />
        {MEAL_KINDS.map((k) => (
          <ChoiceChip key={k.value} label={k.label} selected={kind === k.value} onPress={() => setKind(k.value)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: space.stack }}>
        <ChoiceChip label="All foods" selected={group === null} onPress={() => setGroup(null)} />
        {FOOD_GROUPS.map((g) => (
          <ChoiceChip key={g.value} label={g.label} selected={group === g.value} onPress={() => setGroup(g.value)} />
        ))}
      </ScrollView>
      {restrictive ? (
        <ChoiceChip
          role="checkbox"
          className="self-start"
          label={diet === "vegan" ? "Only vegan foods" : "Only vegetarian foods"}
          selected={onlyMyDiet}
          onPress={() => setOnlyMyDiet((v) => !v)}
        />
      ) : null}
      {foods !== null ? (
        <Text className="text-[13px] text-muted-foreground">{`${shown.length} of ${foods.length} foods · values from USDA FoodData Central`}</Text>
      ) : null}
      {foods === null ? failed ? <LoadFailed what="the food library" onRetry={() => void load()} /> : <RowsSkeleton rows={6} /> : null}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        data={shown}
        keyExtractor={(f) => f.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          foods !== null ? (
            <Text className="py-group text-[17px] text-muted-foreground">No foods match. Try another word or group.</Text>
          ) : undefined
        }
        ItemSeparatorComponent={() => <View className="ml-[68px] h-hairline bg-border" />}
        renderItem={({ item }) => {
          const photo = foodPhoto(item.slug);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${item.servingLabel}, ${formatKcal(item.perServing.calories)} kilocalories`}
              onPress={() => router.push({ pathname: "/foods/[id]", params: meal ? { id: item.id, meal } : { id: item.id } })}
              className="min-h-[72px] flex-row items-center gap-item active:opacity-70"
            >
              {photo ? (
                <Image source={photo} style={{ width: 56, height: 56, borderRadius: 14 }} contentFit="cover" />
              ) : (
                <View className="h-[56px] w-[56px] rounded-[14px] bg-muted" />
              )}
              <View className="flex-1">
                <Text className="text-[17px] text-foreground">{item.name}</Text>
                <Text className="text-[13px] text-muted-foreground">{item.servingLabel}</Text>
              </View>
              <View className="items-end">
                <Text className="text-[17px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                  {`${formatKcal(item.perServing.calories)} kcal`}
                </Text>
                <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                  {`${formatAmount(item.perServing.protein)} g protein`}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}
