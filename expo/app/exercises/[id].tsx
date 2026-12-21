import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { getExercise, getExerciseProgress, type GetExerciseOutput, type GetExerciseProgressOutput } from "@/lib/api.gen";
import { exerciseArt } from "@/lib/exercise-art";
import { readable } from "@/lib/layout";
import { difficultyLabel, exerciseCategoryLabel, formatDay, formatKg, formatSet, useLifeColors } from "@/lib/lifeos";
import { symbolProps } from "@/lib/symbols";
import { space } from "@/lib/theme";

export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const life = useLifeColors();
  const violet = life.hue("violet");
  const [exercise, setExercise] = useState<GetExerciseOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [progress, setProgress] = useState<GetExerciseProgressOutput | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setExercise(await getExercise({ id }));
    } catch {
      setFailed(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
    // Their own record of this exercise; the page is complete without it, so a failure here stays quiet.
    getExerciseProgress({ id })
      .then(setProgress)
      .catch(() => {});
  }, [load, id]);

  const art = exercise ? exerciseArt(exercise.slug) : undefined;

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ title: exercise?.name ?? "" }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + space.group }}
      >
        {!exercise ? (
          <View style={{ padding: space.margin }}>
            {failed ? <LoadFailed what="this exercise" onRetry={() => void load()} /> : <RowsSkeleton rows={6} />}
          </View>
        ) : (
          <>
            {art ? (
              <Image
                source={art}
                style={{ width: "100%", aspectRatio: 1 }}
                contentFit="cover"
                accessibilityLabel={`Illustration of the ${exercise.name} with ${exercise.primaryMuscles.join(", ")} highlighted`}
              />
            ) : null}
            <View style={{ padding: space.margin, gap: space.group }}>
              <View className="gap-stack">
                <Text accessibilityRole="header" className="text-[28px] font-bold text-foreground">
                  {exercise.name}
                </Text>
                <Text className="text-[17px] text-muted-foreground">{exercise.summary}</Text>
              </View>

              <Card className="px-inset">
                <Fact first label="Level" value={difficultyLabel(exercise.difficulty)} />
                <Fact label="Area" value={exerciseCategoryLabel(exercise.category)} />
                <Fact label="You need" value={exercise.equipment} />
              </Card>

              {progress?.best ? (
                <View className="gap-item">
                  <Heading>Your record</Heading>
                  <Card className="gap-stack p-inset">
                    <View className="flex-row items-baseline justify-between gap-item">
                      <Text className="text-[28px] font-bold text-primary" style={{ fontVariant: ["tabular-nums"], lineHeight: 34 }}>
                        {formatSet(progress.best)}
                      </Text>
                      <Text className="text-[15px] text-muted-foreground">{`Best set · ${formatDay(progress.best.date)}`}</Text>
                    </View>
                    {progress.estimatedOneRepMaxKg !== null ? (
                      <Text className="text-[15px] text-muted-foreground">
                        {`Estimated one-rep maximum: about ${formatKg(progress.estimatedOneRepMaxKg)} kg. An estimate from your best set, not a tested lift.`}
                      </Text>
                    ) : null}
                    {progress.recent.map((day) => (
                      <View key={day.date}>
                        <View className="h-hairline bg-border" />
                        <View className="min-h-[44px] flex-row items-center gap-item py-stack">
                          <Text className="w-[96px] text-[15px] text-muted-foreground">{formatDay(day.date)}</Text>
                          <Text className="flex-1 text-[15px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                            {day.sets.map(formatSet).join("  ·  ")}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </Card>
                </View>
              ) : null}

              <View className="gap-item">
                <Heading>Muscles worked</Heading>
                <View className="flex-row flex-wrap gap-stack">
                  {exercise.primaryMuscles.map((m) => (
                    <View key={m} accessible accessibilityLabel={`${m}, main muscle`} className="min-h-[36px] justify-center rounded-full px-[14px]" style={{ backgroundColor: `${violet}2e` }}>
                      <Text className="text-[15px] font-semibold" style={{ color: violet }}>
                        {m}
                      </Text>
                    </View>
                  ))}
                  {exercise.secondaryMuscles.map((m) => (
                    <View key={m} accessible accessibilityLabel={`${m}, supporting muscle`} className="min-h-[36px] justify-center rounded-full bg-muted px-[14px]">
                      <Text className="text-[15px] text-foreground">{m}</Text>
                    </View>
                  ))}
                </View>
                <Text className="text-[13px] text-muted-foreground">Violet marks the main muscles; the others help.</Text>
              </View>

              <View className="gap-item">
                <Heading>How to do it</Heading>
                {exercise.steps.map((step, i) => (
                  <View key={step} className="flex-row gap-item">
                    <View className="h-[28px] w-[28px] items-center justify-center rounded-full" style={{ backgroundColor: violet }}>
                      <Text className="text-[15px] font-bold text-background" style={{ fontVariant: ["tabular-nums"] }}>
                        {String(i + 1)}
                      </Text>
                    </View>
                    <Text className="flex-1 text-[17px] text-foreground" style={{ lineHeight: 24, paddingTop: 2 }}>
                      {step}
                    </Text>
                  </View>
                ))}
              </View>

              <View className="gap-item">
                <Heading>Coaching cues</Heading>
                <Card className="px-inset">
                  {exercise.cues.map((cue, i) => (
                    <Row key={cue} first={i === 0} text={cue} symbol="checkmark.circle.fill" color={life.done} />
                  ))}
                </Card>
              </View>

              <View className="gap-item">
                <Heading>Common mistakes</Heading>
                <Card className="px-inset">
                  {exercise.mistakes.map((mistake, i) => (
                    <Row key={mistake} first={i === 0} text={mistake} symbol="xmark.circle.fill" color={life.inProgress} />
                  ))}
                </Card>
              </View>

              <View className="gap-item">
                <Heading>Make it fit you</Heading>
                <Card className="gap-inline p-inset">
                  <Text className="text-[13px] font-semibold text-muted-foreground">Easier</Text>
                  <Text className="text-[17px] text-foreground">{exercise.easier}</Text>
                </Card>
                <Card className="gap-inline p-inset">
                  <Text className="text-[13px] font-semibold text-muted-foreground">Harder</Text>
                  <Text className="text-[17px] text-foreground">{exercise.harder}</Text>
                </Card>
              </View>

              <Text className="text-[13px] text-muted-foreground">
                The picture is an illustration made for MILLIONmac, not a photo or a video, and its highlighted muscles are a guide. Stop if you feel pain, and ask a qualified trainer or doctor first if you have an injury or a health condition.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="text-[15px] font-semibold text-muted-foreground">
      {children}
    </Text>
  );
}

function Fact({ label, value, first = false }: { label: string; value: string; first?: boolean }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`}>
      {first ? null : <View className="h-hairline bg-border" />}
      <View className="min-h-[44px] flex-row items-center justify-between gap-item">
        <Text className="text-[17px] text-muted-foreground">{label}</Text>
        <Text className="flex-1 text-right text-[17px] text-foreground">{value}</Text>
      </View>
    </View>
  );
}

function Row({ text, symbol, color, first }: { text: string; symbol: "checkmark.circle.fill" | "xmark.circle.fill"; color: string; first: boolean }) {
  return (
    <View>
      {first ? null : <View className="ml-[34px] h-hairline bg-border" />}
      <View className="min-h-[48px] flex-row items-center gap-item py-stack">
        <SymbolView {...symbolProps(symbol)} size={22} tintColor={color} />
        <Text className="flex-1 text-[17px] text-foreground">{text}</Text>
      </View>
    </View>
  );
}
