import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { Platform, Pressable, SectionList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ProgressRing } from "@/components/native";
import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { randomUUID } from "expo-crypto";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import {
  addWater,
  deleteWater,
  getNutritionDay,
  getNutritionWeek,
  type GetNutritionDayOutput,
  type GetNutritionWeekOutput,
} from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { foodPhoto } from "@/lib/food-photos";
import { readable } from "@/lib/layout";
import { formatAmount, formatKcal, formatServings, localDate, mealLabel, MEALS, useLifeColors } from "@/lib/lifeos";
import { space } from "@/lib/theme";
import { subscribeNutritionRefresh } from "@/lib/nutrition-refresh";
import { RetryableAdds } from "@/lib/retryable-add";

type Entry = GetNutritionDayOutput["entries"][number];

const MISSING_LABELS: Record<string, string> = {
  age: "age",
  height: "height",
  weight: "weight",
  activity: "activity level",
  goal: "fitness goal",
};

export default function NutritionScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const life = useLifeColors();
  const [day, setDay] = useState<GetNutritionDayOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const loadVersion = useRef(0);
  const toast = useToast();
  const [week, setWeek] = useState<GetNutritionWeekOutput | null>(null);
  // Water added on this screen and not yet confirmed by a fresh read of the day.
  const [waterAdded, setWaterAdded] = useState(0);
  const waterAttempts = useRef(new RetryableAdds<{ id: string; date: string; ml: number }>());
  const waterWrites = useRef(0);

  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    try {
      const [next, days] = await Promise.all([
        getNutritionDay({ date: localDate() }),
        getNutritionWeek({ date: localDate() }).catch(() => null),
      ]);
      if (version !== loadVersion.current || waterWrites.current > 0) return;
      setDay(next);
      setWaterAdded(0);
      if (days) setWeek(days);
      setFailed(false);
    } catch {
      if (version !== loadVersion.current) return;
      setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      const unsubscribe = subscribeNutritionRefresh(() => void load());
      return () => {
        unsubscribe();
        loadVersion.current++;
      };
    }, [load]),
  );

  const sections = useMemo(() => {
    const entries = day?.entries ?? [];
    const known = MEALS.map((m) => ({ title: m.label as string, data: entries.filter((e) => e.meal === m.value) }));
    const other = entries.filter((e) => !MEALS.some((m) => m.value === e.meal));
    return known.concat([{ title: "Other", data: other }]).filter((s) => s.data.length > 0);
  }, [day]);

  const drink = async (ml: number) => {
    const date = localDate();
    const key = `${date}:${ml}`;
    const attempt = waterAttempts.current.begin(key, () => ({ id: randomUUID(), date, ml }));
    if (!attempt) return;
    const { id } = attempt;
    waterWrites.current++;
    loadVersion.current++;
    tick();
    setWaterAdded((n) => n + ml);
    try {
      await addWater(attempt);
      waterAttempts.current.complete(key, true);
      toast.show({
        message: `${ml} ml of water added`,
        action: {
          label: "Undo",
          onPress: () => {
            deleteWater({ id })
              .then(() => load())
              .catch(() => toast.show({ message: "Couldn't undo. Check your connection." }));
          },
        },
      });
    } catch {
      waterAttempts.current.complete(key, false);
      toast.show({ message: "Couldn't save the water. Check your connection and try again." });
    } finally {
      setWaterAdded((n) => n - ml);
      waterWrites.current--;
      if (waterWrites.current === 0) void load();
    }
  };

  const targets = day?.targets ?? null;
  const totals = day?.totals;
  const left = targets && totals ? targets.calories - totals.calories : 0;

  const header = (
    <View>
      <Text className="text-[15px] text-muted-foreground">
        {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
      </Text>
      <Text accessibilityRole="header" className="text-[28px] font-bold text-foreground">
        Nutrition
      </Text>

      {!day && !failed ? (
        <View className="mt-group">
          <RowsSkeleton rows={4} />
        </View>
      ) : null}
      {failed && !day ? <LoadFailed what="your nutrition" onRetry={() => void load()} /> : null}

      {day && totals && targets ? (
        <>
          <View className="mt-group flex-row items-center gap-margin">
            <ProgressRing
              size={132}
              stroke={12}
              progress={totals.calories / targets.calories}
              label={formatKcal(Math.abs(left))}
              caption={left >= 0 ? "kcal left" : "kcal over"}
              accessibilityLabel={
                left >= 0
                  ? `${formatKcal(left)} kilocalories left of ${formatKcal(targets.calories)}`
                  : `${formatKcal(-left)} kilocalories over ${formatKcal(targets.calories)}`
              }
            />
            <View className="flex-1 gap-item">
              <Macro label="Protein" eaten={totals.protein} target={targets.proteinG} color={life.hue("blue")} />
              <Macro label="Carbs" eaten={totals.carbs} target={targets.carbsG} color={life.hue("orange")} />
              <Macro label="Fat" eaten={totals.fat} target={targets.fatG} color={life.hue("violet")} />
            </View>
          </View>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push("/targets")}
            className="mt-item min-h-[44px] justify-center active:opacity-70"
          >
            <Text className="text-[15px] text-primary">{`Estimated target ${formatKcal(targets.calories)} kcal. How it's worked out`}</Text>
          </Pressable>
        </>
      ) : null}

      {day && totals && !targets ? (
        <View className="mt-group gap-item">
          <Text className="text-[34px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"], lineHeight: 41 }}>
            {`${formatKcal(totals.calories)} kcal`}
          </Text>
          <Text className="text-[15px] text-muted-foreground">
            {`eaten today · ${formatAmount(totals.protein)} g protein`}
          </Text>
          <Text className="text-[17px] text-foreground">
            {day.underAge
              ? "Targets are for adults aged 18 and over. With only a birth year, we wait until you are definitely 18."
              : `Add your ${day.missing.map((m) => MISSING_LABELS[m] ?? "details").join(", ")} to see your estimated daily targets.`}
          </Text>
          {!day.underAge ? (
            <Button variant="tinted" onPress={() => router.push("/body")}>
              Add your details
            </Button>
          ) : null}
        </View>
      ) : null}

      {day ? <Water ml={(day.waterMl ?? 0) + waterAdded} target={targets?.waterMl ?? null} color={life.hue("cyan")} onAdd={(ml) => void drink(ml)} /> : null}
      {day && week ? <Week days={week.days} target={targets?.calories ?? null} color={life.hue("orange")} /> : null}

      {day ? (
        <View className="mt-margin gap-stack">
          <Button className="min-h-[52px]" onPress={() => router.push("/foods")}>
            Log food
          </Button>
          <Button variant="tinted" className="min-h-[52px]" onPress={() => router.push("/meal-guide")}>
            What to eat and when
          </Button>
        </View>
      ) : null}
    </View>
  );

  const empty =
    day && day.entries.length === 0 ? (
      <Text className="mt-group text-[17px] text-muted-foreground">What you eat today will be listed here, meal by meal.</Text>
    ) : undefined;

  return (
    <View className="flex-1 bg-background">
      <SectionList
        sections={sections}
        keyExtractor={(item: Entry) => item.id}
        stickySectionHeadersEnabled={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
          paddingBottom: clearance + space.group,
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" className="mb-stack mt-group text-[15px] font-semibold text-muted-foreground">
            {section.title}
          </Text>
        )}
        ItemSeparatorComponent={() => <View className="ml-[60px] h-hairline bg-border" />}
        renderItem={({ item }) => {
          const photo = foodPhoto(item.food.slug);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.food.name}, ${mealLabel(item.meal)}, ${formatKcal(item.eaten.calories)} kilocalories. Edit`}
              onPress={() => router.push({ pathname: "/foods/[id]", params: { id: item.food.id, entry: item.id, servings: String(item.servings), meal: item.meal } })}
              className="min-h-[64px] flex-row items-center gap-item active:opacity-70"
            >
              {photo ? (
                <Image source={photo} style={{ width: 48, height: 48, borderRadius: 12 }} contentFit="cover" />
              ) : (
                <View className="h-[48px] w-[48px] rounded-[12px] bg-muted" />
              )}
              <View className="flex-1">
                <Text className="text-[17px] text-foreground">{item.food.name}</Text>
                <Text className="text-[13px] text-muted-foreground">{`${formatServings(item.servings)} × ${item.food.servingLabel}`}</Text>
              </View>
              <Text className="text-[17px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                {`${formatKcal(item.eaten.calories)} kcal`}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

function Macro({ label, eaten, target, color }: { label: string; eaten: number; target: number; color: string }) {
  const share = target > 0 ? Math.min(1, eaten / target) : 0;
  return (
    <View accessible accessibilityLabel={`${label}: ${Math.round(eaten)} of ${target} grams`} className="gap-inline">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-[15px] text-muted-foreground">{label}</Text>
        <Text className="text-[15px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {`${Math.round(eaten)} / ${target} g`}
        </Text>
      </View>
      <View className="h-[6px] overflow-hidden rounded-full bg-muted">
        <View style={{ width: `${share * 100}%`, height: 6, borderRadius: 3, backgroundColor: color }} />
      </View>
    </View>
  );
}

function Water({ ml, target, color, onAdd }: { ml: number; target: number | null; color: string; onAdd: (ml: number) => void }) {
  const share = target ? Math.min(1, ml / target) : 0;
  return (
    <Card className="mt-margin gap-item p-inset">
      <View className="flex-row items-baseline justify-between" accessible accessibilityLabel={target ? `Water: ${ml} of ${target} millilitres` : `Water: ${ml} millilitres`}>
        <Text className="text-[17px] font-semibold text-foreground">Water</Text>
        <Text className="text-[15px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {target ? `${ml.toLocaleString()} / ${target.toLocaleString()} ml` : `${ml.toLocaleString()} ml today`}
        </Text>
      </View>
      {target ? (
        <View className="h-[8px] overflow-hidden rounded-full bg-muted">
          <View style={{ width: `${share * 100}%`, height: 8, borderRadius: 4, backgroundColor: color }} />
        </View>
      ) : null}
      <View className="flex-row gap-stack">
        <Button variant="tinted" className="flex-1" accessibilityLabel="Add 250 millilitres of water" onPress={() => onAdd(250)}>
          + 250 ml
        </Button>
        <Button variant="tinted" className="flex-1" accessibilityLabel="Add 500 millilitres of water" onPress={() => onAdd(500)}>
          + 500 ml
        </Button>
      </View>
    </Card>
  );
}

function Week({ days, target, color }: { days: GetNutritionWeekOutput["days"]; target: number | null; color: string }) {
  const logged = days.filter((d) => d.entries > 0);
  if (logged.length === 0) return null;
  const top = Math.max(target ?? 0, ...days.map((d) => d.calories), 1);
  const average = Math.round(logged.reduce((n, d) => n + d.calories, 0) / logged.length);
  return (
    <Card className="mt-item gap-item p-inset">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-[17px] font-semibold text-foreground">Last 7 days</Text>
        <Text className="text-[15px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {`${formatKcal(average)} kcal a day on ${logged.length} logged ${logged.length === 1 ? "day" : "days"}`}
        </Text>
      </View>
      <View className="h-[96px] flex-row items-end gap-stack">
        {days.map((d) => {
          const [y, m, dd] = d.date.split("-").map(Number);
          const letter = new Date(y ?? 1970, (m ?? 1) - 1, dd ?? 1).toLocaleDateString(undefined, { weekday: "narrow" });
          return (
            <View key={d.date} className="flex-1 items-center gap-inline" accessible accessibilityLabel={`${d.date}: ${formatKcal(d.calories)} kilocalories`}>
              <View className="w-full flex-1 justify-end overflow-hidden rounded-[8px] bg-muted">
                <View style={{ height: `${(d.calories / top) * 100}%`, backgroundColor: color, borderRadius: 8 }} />
              </View>
              <Text className="text-[13px] text-muted-foreground">{letter}</Text>
            </View>
          );
        })}
      </View>
      {target ? (
        <Text className="text-[13px] text-muted-foreground">{`A full bar is your estimated target of ${formatKcal(target)} kcal or the highest day, whichever is larger.`}</Text>
      ) : null}
    </Card>
  );
}
