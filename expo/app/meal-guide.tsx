import { Image } from "expo-image";
import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, SectionList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  addFoodLogs,
  deleteFoodLogs,
  getMealGuide,
  UNKNOWN_ENUM_VALUE,
  type AddFoodLogsInput,
  type GetMealGuideOutput,
} from "@/lib/api.gen";
import { foodPhoto } from "@/lib/food-photos";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import {
  formatAmount,
  formatClock,
  formatKcal,
  formatServings,
  localDate,
  useLifeColors,
} from "@/lib/lifeos";
import { refreshNutrition } from "@/lib/nutrition-refresh";
import { hairline, space, useThemeColors } from "@/lib/theme";

type Slot = GetMealGuideOutput["slots"][number];
type Idea = Slot["ideas"][number];

const TITLES: Record<string, string> = {
  night: "Night shift meal plan",
  rotating: "Rotating shift meal plan",
  work: "Workday meal plan",
  study: "Study day meal plan",
  home: "Daily meal plan",
};

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

export default function MealGuideScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const life = useLifeColors();
  const colors = useThemeColors();
  const [guide, setGuide] = useState<GetMealGuideOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [logged, setLogged] = useState<Record<string, boolean>>({});
  const attempts = useRef<Record<string, AddFoodLogsInput>>({});
  const saving = useRef(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setGuide(await getMealGuide({ date: localDate() }));
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // The meal that comes up next on the person's own clock.
  const nextKey = useMemo(() => {
    if (!guide) return null;
    const now = new Date().getHours() * 60 + new Date().getMinutes();
    let best: { key: string; wait: number } | null = null;
    for (const slot of guide.slots) {
      const wait = (minutesOf(slot.time) - now + 1440) % 1440;
      if (!best || wait < best.wait) best = { key: slot.key, wait };
    }
    return best?.key ?? null;
  }, [guide]);

  const sections = useMemo(
    () => (guide?.slots ?? []).map((slot) => ({ slot, data: slot.ideas })),
    [guide],
  );

  const logMeal = async (slot: Slot, idea: Idea) => {
    const id = `${slot.key}:${idea.key}`;
    const meal = slot.meal;
    // A meal this version of the app does not know cannot be filed; the foods still open from the list.
    if (meal === UNKNOWN_ENUM_VALUE || saving.current) return;
    saving.current = true;
    setBusy(id);
    const date = localDate();
    const attemptKey = JSON.stringify([
      date,
      id,
      idea.items.map((item) => [item.food.id, item.servings]),
    ]);
    const input = attempts.current[attemptKey] ?? {
      date,
      meal,
      items: idea.items.map((item) => ({
        id: randomUUID(),
        foodId: item.food.id,
        servings: item.servings,
      })),
    };
    attempts.current[attemptKey] = input;
    try {
      const { ids } = await addFoodLogs(input);
      success();
      setLogged((l) => ({ ...l, [id]: true }));
      refreshNutrition();
      toast.show({
        message: `${idea.name} added to today`,
        symbol: "checkmark.circle.fill",
        action: {
          label: "Undo",
          onPress: () => {
            void deleteFoodLogs({ ids })
              .then(() => {
                delete attempts.current[attemptKey];
                setLogged((l) => ({ ...l, [id]: false }));
                refreshNutrition();
              })
              .catch(() =>
                toast.show({ message: "Couldn't undo. Remove the foods from the Nutrition tab." }),
              );
          },
        },
      });
    } catch {
      refreshNutrition();
      toast.show({
        message:
          "Couldn't confirm this meal was saved. Check your connection and retry here safely.",
      });
    } finally {
      saving.current = false;
      setBusy(null);
    }
  };

  const header = (
    <View className="pb-stack">
      {!guide ? (
        failed ? (
          <LoadFailed what="your meal plan" onRetry={() => void load()} />
        ) : (
          <RowsSkeleton rows={6} />
        )
      ) : (
        <View className="gap-stack">
          <Text accessibilityRole="header" className="text-[28px] font-bold text-foreground">
            {TITLES[guide.pattern] ?? "Daily meal plan"}
          </Text>
          <Text className="text-[17px] text-muted-foreground">
            {guide.timesAssumed
              ? `Timed for a typical day, waking at ${formatClock(guide.wakeTime)}. Set your wake-up time and bedtime on the You tab to fit your own.`
              : `Timed around waking at ${formatClock(guide.wakeTime)} and sleeping at ${formatClock(guide.sleepTime)}.`}
          </Text>
          <Text className="text-[15px] text-muted-foreground">
            {guide.dailyCalories !== null
              ? `Portions are sized for your estimated ${formatKcal(guide.dailyCalories)} kcal a day.`
              : "Portions are starting amounts. Add your body details to size them for you."}
          </Text>
          {guide.lifestyle === null ? (
            <Button variant="tinted" className="mt-stack" onPress={() => router.push("/body")}>
              Choose your shift or lifestyle
            </Button>
          ) : null}
        </View>
      )}
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <SectionList
        sections={sections}
        keyExtractor={(idea, i) => `${idea.key}-${i}`}
        stickySectionHeadersEnabled={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          padding: space.margin,
          paddingBottom: insets.bottom + space.group,
        }}
        ListHeaderComponent={header}
        ListFooterComponent={
          guide ? (
            <Text className="mt-group text-[13px] text-muted-foreground">
              These are everyday eating suggestions built from the foods in your library, with
              values from USDA FoodData Central. They are estimates, not medical advice, and they do
              not check allergies: skip anything you cannot eat.
            </Text>
          ) : undefined
        }
        renderSectionHeader={({ section: { slot } }) => {
          const next = slot.key === nextKey;
          return (
            <View className="mt-group gap-inline pb-item">
              <View className="flex-row items-center gap-stack">
                <Text
                  className="text-[22px] font-bold"
                  style={{
                    color: next ? colors.primary : colors.foreground,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {formatClock(slot.time)}
                </Text>
                {next ? (
                  <View className="rounded-full bg-primary px-[10px] py-[3px]">
                    <Text className="text-[13px] font-semibold text-primary-foreground">Next</Text>
                  </View>
                ) : null}
              </View>
              <Text
                accessibilityRole="header"
                className="text-[17px] font-semibold text-foreground"
              >
                {slot.label}
              </Text>
              <Text className="text-[15px] text-muted-foreground">
                {slot.targetCalories !== null
                  ? `About ${formatKcal(slot.targetCalories)} kcal. ${slot.tip}`
                  : slot.tip}
              </Text>
              <Pressable
                accessibilityRole="link"
                onPress={() =>
                  router.push({ pathname: "/foods", params: { kind: slot.kind, meal: slot.meal } })
                }
                className="min-h-[44px] justify-center active:opacity-70"
              >
                <Text className="text-[15px] text-primary">See all foods for this meal</Text>
              </Pressable>
              {slot.ideas.length === 0 ? (
                <Text className="text-[15px] text-muted-foreground">
                  No ready-made meal fits your diet here yet. Pick foods from the library instead.
                </Text>
              ) : null}
            </View>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: space.item }} />}
        renderItem={({ item: idea, section: { slot } }) => {
          const id = `${slot.key}:${idea.key}`;
          const done = logged[id] === true;
          return (
            <Card className="p-inset">
              <View className="flex-row items-center gap-item">
                <View className="flex-row">
                  {idea.items.slice(0, 3).map((item, i) => {
                    const photo = foodPhoto(item.food.slug);
                    return (
                      <View
                        key={item.food.id}
                        className="overflow-hidden rounded-full bg-muted"
                        style={{
                          width: 44,
                          height: 44,
                          marginLeft: i === 0 ? 0 : -14,
                          borderWidth: 2,
                          borderColor: colors.card,
                        }}
                      >
                        {photo ? (
                          <Image
                            source={photo}
                            style={{ width: "100%", height: "100%" }}
                            contentFit="cover"
                          />
                        ) : null}
                      </View>
                    );
                  })}
                </View>
                <View className="flex-1">
                  <Text className="text-[17px] font-semibold text-foreground">{idea.name}</Text>
                  <Text
                    className="text-[13px] text-muted-foreground"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {`${formatKcal(idea.calories)} kcal, ${formatAmount(Math.round(idea.protein))} g protein`}
                  </Text>
                </View>
              </View>
              <View className="mt-stack">
                {idea.items.map((item, i) => (
                  <View key={item.food.id}>
                    {i > 0 ? <View style={{ height: hairline }} className="bg-border" /> : null}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${formatServings(item.servings)} times ${item.food.name}, ${item.food.servingLabel}. Open food`}
                      onPress={() =>
                        router.push({
                          pathname: "/foods/[id]",
                          params: {
                            id: item.food.id,
                            meal: slot.meal,
                            servings: String(item.servings),
                          },
                        })
                      }
                      className="min-h-[44px] flex-row items-center gap-item active:opacity-70"
                    >
                      <Text
                        className="w-[40px] text-[15px] font-semibold"
                        style={{ color: life.hue("cyan"), fontVariant: ["tabular-nums"] }}
                      >
                        {`${formatServings(item.servings)}×`}
                      </Text>
                      <View className="flex-1">
                        <Text className="text-[15px] text-foreground">{item.food.name}</Text>
                        <Text className="text-[13px] text-muted-foreground">
                          {item.food.servingLabel}
                        </Text>
                      </View>
                      <Text
                        className="text-[15px] text-muted-foreground"
                        style={{ fontVariant: ["tabular-nums"] }}
                      >
                        {`${formatKcal(item.calories)} kcal`}
                      </Text>
                    </Pressable>
                  </View>
                ))}
              </View>
              <Button
                variant={done ? "ghost" : "tinted"}
                className="mt-stack"
                disabled={done || busy !== null}
                onPress={() => void logMeal(slot, idea)}
              >
                {done ? "Added to today" : busy === id ? "Adding…" : "Add this meal to today"}
              </Button>
            </Card>
          );
        }}
      />
    </View>
  );
}
