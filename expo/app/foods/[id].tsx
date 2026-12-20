import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChoiceChip } from "@/components/ChoiceChip";
import { Stepper } from "@/components/native";
import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addFoodLog, deleteFoodLog, getFood, updateFoodLog, type GetFoodOutput } from "@/lib/api.gen";
import { foodPhoto } from "@/lib/food-photos";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { dietLabel, formatAmount, formatKcal, formatServings, localDate, mealForHour, mealLabel, MEALS, type MealValue } from "@/lib/lifeos";
import { space } from "@/lib/theme";
import { refreshNutrition } from "@/lib/nutrition-refresh";

const isMeal = (v: string | undefined): v is MealValue => MEALS.some((m) => m.value === v);

export default function FoodScreen() {
  const params = useLocalSearchParams<{ id: string; entry?: string; servings?: string; meal?: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const editing = typeof params.entry === "string" && params.entry.length > 0;
  const [food, setFood] = useState<GetFoodOutput | null>(null);
  const [failed, setFailed] = useState(false);
  // The stepper counts half servings, so it stays on whole numbers.
  const [halves, setHalves] = useState(() => {
    const given = Number(params.servings);
    return given > 0 ? Math.max(1, Math.round(given * 2)) : 2;
  });
  const [meal, setMeal] = useState<MealValue>(() => (isMeal(params.meal) ? params.meal : mealForHour(new Date().getHours())));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setFood(await getFood({ id: params.id }));
    } catch {
      setFailed(true);
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const servings = halves / 2;
  const photo = food ? foodPhoto(food.slug) : undefined;

  const save = async () => {
    if (!food) return;
    setSaving(true);
    setError(null);
    try {
      if (editing && params.entry) {
        await updateFoodLog({ id: params.entry, servings, meal });
        toast.show({ message: `${food.name} updated` });
      } else {
        const entry = await addFoodLog({ date: localDate(), meal, foodId: food.id, servings });
        success();
        toast.show({
          message: `${food.name} added to ${mealLabel(meal)}`,
          symbol: "checkmark.circle.fill",
          action: {
            label: "Undo",
            onPress: () => {
              void deleteFoodLog({ id: entry.id }).then(() => refreshNutrition()).catch(() => {
                toast.show({ message: "Couldn't undo. Open the entry and try removing it again." });
              });
            },
          },
        });
      }
      router.dismissTo("/nutrition");
    } catch {
      setError("Couldn't save. Check your connection and try again.");
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!params.entry || !food) return;
    setSaving(true);
    try {
      await deleteFoodLog({ id: params.entry });
      toast.show({ message: `${food.name} removed` });
      router.dismissTo("/nutrition");
    } catch {
      setError("Couldn't remove it. Try again.");
      setSaving(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ title: food?.name ?? "" }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + space.group }}
      >
        {!food ? (
          <View style={{ padding: space.margin }}>
            {failed ? <LoadFailed what="this food" onRetry={() => void load()} /> : <RowsSkeleton rows={5} />}
          </View>
        ) : (
          <>
            {photo ? (
              <Image source={photo} style={{ width: "100%", aspectRatio: 4 / 3 }} contentFit="cover" accessibilityLabel={`Photo of ${food.name}`} />
            ) : null}
            <View style={{ padding: space.margin, gap: space.group }}>
              <View>
                <Text accessibilityRole="header" className="text-[28px] font-bold text-foreground">
                  {food.name}
                </Text>
                <Text className="text-[15px] text-muted-foreground">{`${dietLabel(food.diet)} · per ${food.servingLabel}`}</Text>
                <View className="mt-item flex-row items-baseline gap-stack">
                  <Text className="text-[34px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"], lineHeight: 41 }}>
                    {formatKcal(food.perServing.calories)}
                  </Text>
                  <Text className="text-[17px] text-muted-foreground">kcal</Text>
                </View>
              </View>

              <View className="flex-row gap-stack">
                <Amount label="Protein" value={food.perServing.protein} />
                <Amount label="Carbs" value={food.perServing.carbs} />
                <Amount label="Fat" value={food.perServing.fat} />
                <Amount label="Fibre" value={food.perServing.fiber} />
              </View>

              <View className="gap-item">
                <Text accessibilityRole="header" className="text-[15px] font-semibold text-muted-foreground">
                  {editing ? "Your entry" : "Add to your day"}
                </Text>
                <View className="flex-row flex-wrap gap-stack">
                  {MEALS.map((m) => (
                    <ChoiceChip key={m.value} label={m.label} selected={meal === m.value} onPress={() => setMeal(m.value)} />
                  ))}
                </View>
                <Stepper
                  label="Servings"
                  detail={`${formatKcal(food.perServing.calories * servings)} kcal · ${formatAmount(Math.round(food.perServing.protein * servings * 10) / 10)} g protein`}
                  value={halves}
                  min={1}
                  max={40}
                  onChange={setHalves}
                  format={(h) => formatServings(h / 2)}
                />
                {error ? <Text className="text-[15px] text-destructive">{error}</Text> : null}
                <Button className="min-h-[52px]" disabled={saving} onPress={() => void save()}>
                  {saving ? "Saving…" : editing ? "Save changes" : `Add to ${mealLabel(meal)}`}
                </Button>
                {editing ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={saving}
                    onPress={() => void remove()}
                    className="min-h-[44px] items-center justify-center active:opacity-70"
                  >
                    <Text className="text-destructive">Remove from today</Text>
                  </Pressable>
                ) : null}
              </View>

              {food.micros.length > 0 ? (
                <View className="gap-item">
                  <Text accessibilityRole="header" className="text-[15px] font-semibold text-muted-foreground">
                    Vitamins and minerals per serving
                  </Text>
                  <Card className="px-inset">
                    {food.micros.map((m, i) => (
                      <View key={m.label}>
                        {i > 0 ? <View className="h-hairline bg-border" /> : null}
                        <View className="min-h-[44px] flex-row items-center justify-between">
                          <Text className="text-[17px] text-foreground">{m.label}</Text>
                          <Text className="text-[17px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                            {`${formatAmount(m.amount)} ${m.unit}`}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </Card>
                </View>
              ) : null}

              <Text className="text-[13px] text-muted-foreground">
                {`Values from ${food.source}${food.sourceName ? `: "${food.sourceName}"` : ""}. Real foods vary, so treat these as estimates, not medical advice.`}
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Amount({ label, value }: { label: string; value: number }) {
  return (
    <Card className="flex-1 items-center px-stack py-item" accessible accessibilityLabel={`${label}: ${formatAmount(value)} grams`}>
      <Text className="text-[17px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
        {`${formatAmount(value)} g`}
      </Text>
      <Text className="text-[13px] text-muted-foreground">{label}</Text>
    </Card>
  );
}
