import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { getNutritionDay, type GetNutritionDayOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { formatKcal, localDate } from "@/lib/lifeos";
import { space } from "@/lib/theme";

type Targets = NonNullable<GetNutritionDayOutput["targets"]>;

export default function TargetsScreen() {
  const insets = useSafeAreaInsets();
  const [day, setDay] = useState<GetNutritionDayOutput | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setDay(await getNutritionDay({ date: localDate() }));
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const t = day?.targets ?? null;

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group, gap: space.group }}
    >
      {!day ? (
        failed ? (
          <LoadFailed what="your targets" onRetry={() => void load()} />
        ) : (
          <RowsSkeleton rows={5} />
        )
      ) : !t ? (
        <View className="gap-item">
          <Text className="text-[17px] text-foreground">
            {day.underAge
              ? "Targets are for adults aged 18 and over. With only a birth year, we wait until you are definitely 18."
              : "Add your age, height, weight, activity level and goal to see your estimated targets."}
          </Text>
          {!day.underAge ? <Button onPress={() => router.push("/body")}>Add your details</Button> : null}
        </View>
      ) : (
        <>
          <View>
            <Text className="text-[15px] text-muted-foreground">Estimated for each day</Text>
            <View className="flex-row items-baseline gap-stack">
              <Text className="text-[34px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"], lineHeight: 41 }}>
                {formatKcal(t.calories)}
              </Text>
              <Text className="text-[17px] text-muted-foreground">kcal</Text>
            </View>
          </View>

          <Card className="px-inset">
            <Row label="Protein" value={`${t.proteinG} g`} />
            <Row label="Carbohydrates" value={`${t.carbsG} g`} line />
            <Row label="Fat" value={`${t.fatG} g`} line />
            <Row label="Fibre" value={`${t.fiberG} g`} line />
            <Row label="Water" value={`${(t.waterMl / 1000).toFixed(1).replace(/\.0$/, "")} litres`} line />
          </Card>

          <View className="gap-item">
            <Text accessibilityRole="header" className="text-[15px] font-semibold text-muted-foreground">
              How it's worked out
            </Text>
            {steps(t).map((s, i) => (
              <View key={s.title} className="flex-row gap-item">
                <Text className="w-[22px] text-[17px] font-semibold text-primary">{String(i + 1)}</Text>
                <View className="flex-1">
                  <Text className="text-[17px] text-foreground">{s.title}</Text>
                  <Text className="text-[15px] text-muted-foreground">{s.detail}</Text>
                </View>
              </View>
            ))}
          </View>

          <Text className="text-[13px] text-muted-foreground">
            These are estimates for healthy adults, not a medical prescription. If you are pregnant, under medical care or have a
            health condition, follow your doctor or dietitian instead.
          </Text>
          <Button variant="tinted" onPress={() => router.push("/body")}>
            Change my details
          </Button>
        </>
      )}
    </ScrollView>
  );
}

function steps(t: Targets) {
  const adjustment =
    t.adjustmentPercent === 0
      ? "Your goal keeps you at that level."
      : t.adjustmentPercent < 0
        ? `Your goal takes ${-t.adjustmentPercent}% off. The app never goes lower than that.`
        : `Your goal adds ${t.adjustmentPercent}%.`;
  return [
    {
      title: `At rest your body uses about ${formatKcal(t.restingCalories)} kcal`,
      detail: "From your weight, height and age (and sex, if you gave it), with the Mifflin-St Jeor equation.",
    },
    {
      title: `With your activity, about ${formatKcal(t.maintenanceCalories)} kcal`,
      detail: `Resting energy × ${t.activityFactor} for how active you said you are. This keeps your weight steady.`,
    },
    { title: `Your target is ${formatKcal(t.calories)} kcal`, detail: adjustment },
    { title: `Protein: ${t.proteinG} g`, detail: `${t.proteinPerKg} g for each kilogram you weigh.` },
    { title: `Fat: ${t.fatG} g, carbohydrates: ${t.carbsG} g`, detail: "A quarter of your calories from fat; carbohydrates fill what is left." },
    { title: `Fibre: ${t.fiberG} g, water: ${(t.waterMl / 1000).toFixed(1).replace(/\.0$/, "")} litres`, detail: "14 g of fibre per 1,000 kcal, and 35 ml of water per kilogram." },
  ];
}

function Row({ label, value, line }: { label: string; value: string; line?: boolean }) {
  return (
    <View>
      {line ? <View className="h-hairline bg-border" /> : null}
      <View className="min-h-[44px] flex-row items-center justify-between">
        <Text className="text-[17px] text-foreground">{label}</Text>
        <Text className="text-[17px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {value}
        </Text>
      </View>
    </View>
  );
}
