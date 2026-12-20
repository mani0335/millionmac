import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";
import { Platform, Pressable, SectionList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ActivityRings } from "@/components/ActivityRings";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { HabitCheck } from "@/components/HabitCheck";
import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { TabActionFab } from "@/components/tab-action";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  getDay,
  getMealGuide,
  getNutritionDay,
  getProfile,
  setHabitLog,
  type GetDayOutput,
  type GetMealGuideOutput,
  type GetNutritionDayOutput,
} from "@/lib/api.gen";
import { foodPhoto } from "@/lib/food-photos";
import { tick } from "@/lib/haptics";
import {
  DAY_LETTERS,
  dayMessage,
  formatAmount,
  formatClock,
  formatKcal,
  habitSymbol,
  localDate,
  nextSlot,
  stepFor,
  targetLabel,
  TIMES_OF_DAY,
  useLifeColors,
  weekdayOf,
} from "@/lib/lifeos";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { tabAction } from "@/lib/tabs";
import { space, useThemeColors } from "@/lib/theme";

type Item = GetDayOutput["items"][number];
type Log = NonNullable<Item["log"]>;

function summarize(items: Item[]) {
  const scheduled = items.length;
  const completed = items.filter((i) => i.log?.status === "completed").length;
  const inProgress = items.filter((i) => i.log?.status === "in_progress").length;
  const skipped = items.filter((i) => i.log?.status === "skipped").length;
  return {
    scheduled,
    completed,
    inProgress,
    skipped,
    pending: scheduled - completed - inProgress - skipped,
    percent: scheduled === 0 ? null : Math.round((completed / scheduled) * 100),
  };
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const theme = useThemeColors();
  const life = useLifeColors();
  const toast = useToast();
  const [day, setDay] = useState<GetDayOutput | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // The food side of the day; the habit part of the screen never waits on these.
  const [nutrition, setNutrition] = useState<GetNutritionDayOutput | null>(null);
  const [guide, setGuide] = useState<GetMealGuideOutput | null>(null);
  const dateRef = useRef(localDate());
  // Bumped by every write, so a load that started before it cannot overwrite what was just tapped.
  const writes = useRef(0);
  const latest = useRef<GetDayOutput | null>(null);
  latest.current = day;

  const load = useCallback(async () => {
    dateRef.current = localDate();
    const started = writes.current;
    try {
      const next = await getDay({ date: dateRef.current });
      if (started !== writes.current) return;
      setDay(next);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      getProfile()
        .then((p) => setName(p.fullName))
        .catch(() => {});
      const date = localDate();
      getNutritionDay({ date })
        .then(setNutrition)
        .catch(() => {});
      getMealGuide({ date })
        .then(setGuide)
        .catch(() => {});
    }, [load]),
  );

  const write = useCallback(
    async (item: Item, next: Log | null) => {
      const before = item.log;
      const apply = (log: Log | null) =>
        setDay((d) =>
          d ? { ...d, items: d.items.map((i) => (i.habit.id === item.habit.id ? { ...i, log } : i)) } : d,
        );
      writes.current += 1;
      apply(next);
      try {
        await setHabitLog({
          habitId: item.habit.id,
          date: dateRef.current,
          status: next ? (next.status as "completed" | "in_progress" | "skipped") : null,
          value: next?.value,
          note: next?.note,
        });
        void load();
        return true;
      } catch {
        apply(before);
        toast.show({ message: "Couldn't save. Try again." });
        return false;
      }
    },
    [load, toast],
  );

  const complete = useCallback(
    async (item: Item) => {
      const before = item.log;
      if (before?.status === "completed") {
        await write(item, null);
        return;
      }
      tick();
      const ok = await write(item, { status: "completed", value: item.habit.target, note: null });
      if (ok) {
        toast.show({
          message: `${item.habit.name} done`,
          action: { label: "Undo", onPress: () => void write({ ...item, log: null }, before) },
        });
      }
    },
    [toast, write],
  );

  const addStep = useCallback(
    (item: Item) => {
      tick();
      // Read the value on screen now, so two quick taps add twice.
      const shown = latest.current?.items.find((i) => i.habit.id === item.habit.id)?.log?.value ?? item.log?.value ?? 0;
      const value = Math.min(item.habit.target, shown + stepFor(item.habit));
      void write(item, { status: value >= item.habit.target ? "completed" : "in_progress", value, note: null });
    },
    [write],
  );

  const items = day?.items ?? [];
  const summary = useMemo(() => summarize(items), [items]);
  const sections = useMemo(
    () =>
      TIMES_OF_DAY.map((t) => ({
        title: t.label as string,
        data: items.filter((i) => i.habit.timeOfDay === t.value),
      }))
        .concat([{ title: "Other", data: items.filter((i) => !TIMES_OF_DAY.some((t) => t.value === i.habit.timeOfDay)) }])
        .filter((s) => s.data.length > 0),
    [items],
  );

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const dateLine = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const first = name?.trim().split(" ")[0] ?? null;

  // Food figures come from the server's totals and targets; without targets the rings stay empty.
  const targets = nutrition?.targets ?? null;
  const eaten = nutrition?.totals ?? null;
  const share = (done: number | undefined, goal: number | undefined) =>
    done === undefined || !goal ? null : Math.min(1, done / goal);
  const caloriesShare = share(eaten?.calories, targets?.calories);
  const proteinShare = share(eaten?.protein, targets?.proteinG);
  const pct = (v: number | null) => (v === null ? "–" : `${Math.round(v * 100)}%`);
  const caloriesLeft = targets && eaten ? Math.round(targets.calories - eaten.calories) : null;
  const proteinLeft = targets && eaten ? Math.round(targets.proteinG - eaten.protein) : null;

  const slot = guide ? nextSlot(guide.slots) : null;
  const idea = slot?.ideas[0] ?? null;
  const photo = idea?.items[0] ? foodPhoto(idea.items[0].food.slug) : undefined;

  const header = (
    <View>
      <View className="flex-row items-center gap-item">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Your profile"
          onPress={() => router.navigate("/profile")}
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80"
        >
          {first ? (
            <Text className="text-[17px] font-bold text-primary-foreground">{first.charAt(0).toUpperCase()}</Text>
          ) : (
            <SymbolView {...symbolProps("person")} size={22} tintColor={theme.primaryForeground} />
          )}
        </Pressable>
        <Text className="flex-1 text-[15px] text-muted-foreground">{dateLine}</Text>
      </View>
      <Text accessibilityRole="header" className="mt-stack text-[28px] font-bold text-foreground" style={{ letterSpacing: -0.4 }}>
        {first ? `${greeting}, ${first}` : greeting}
      </Text>

      {day ? (
        <Panel className="mt-margin flex-row items-center gap-inset p-inset">
          <ActivityRings
            rings={[
              { progress: summary.percent === null ? null : summary.percent / 100, color: theme.primary },
              { progress: caloriesShare, color: theme.accent2 },
              { progress: proteinShare, color: theme.accent3 },
            ]}
            accessibilityLabel={
              summary.percent === null ? "Nothing scheduled today" : `${summary.percent} percent of today's habits done`
            }
          >
            <SymbolView {...symbolProps("figure.run")} size={26} tintColor={theme.primary} />
          </ActivityRings>
          <View className="flex-1">
            <Text
              className="text-[44px] font-bold text-foreground"
              style={{ lineHeight: 52, letterSpacing: -1.5, fontVariant: ["tabular-nums"] }}
            >
              {summary.percent === null ? "–" : `${summary.percent}%`}
            </Text>
            <Text className="text-[15px] text-muted-foreground">{dayMessage(summary)}</Text>
            <View className="mt-item gap-stack">
              <Legend label="Habits" value={pct(summary.percent === null ? null : summary.percent / 100)} color={theme.primary} />
              <Legend label="Calories" value={pct(caloriesShare)} color={theme.accent2} />
              <Legend label="Protein" value={pct(proteinShare)} color={theme.accent3} />
            </View>
          </View>
        </Panel>
      ) : null}

      {day ? (
        <View className="mt-stack flex-row gap-stack">
          <Tile
            symbol={<SymbolView {...symbolProps("flame")} size={20} tintColor={theme.primary} />}
            tint={theme.primary}
            label={day.streak.current > 0 || day.streak.longest === 0 ? "Streak" : "Best streak"}
            value={`${day.streak.current > 0 ? day.streak.current : day.streak.longest}`}
            unit={(day.streak.current > 0 ? day.streak.current : day.streak.longest) === 1 ? "day" : "days"}
            onPress={() => router.navigate("/habits")}
          />
          <Tile
            symbol={<SymbolView {...symbolProps("bolt")} size={20} tintColor={theme.accent2} />}
            tint={theme.accent2}
            label="Calories"
            value={caloriesLeft === null ? "Set up" : formatKcal(Math.abs(caloriesLeft))}
            unit={caloriesLeft === null ? "" : caloriesLeft < 0 ? "over" : "left"}
            onPress={() => router.navigate(caloriesLeft === null && nutrition ? "/body" : "/nutrition")}
          />
          <Tile
            symbol={<SymbolView {...symbolProps("dumbbell")} size={20} tintColor={theme.accent3} />}
            tint={theme.accent3}
            label="Protein"
            value={proteinLeft === null ? "Set up" : `${Math.abs(proteinLeft)} g`}
            unit={proteinLeft === null ? "" : proteinLeft < 0 ? "over" : "left"}
            onPress={() => router.navigate(proteinLeft === null && nutrition ? "/body" : "/nutrition")}
          />
        </View>
      ) : null}

      {day && slot ? (
        <Panel className="mt-stack p-inset">
          <View className="flex-row items-center gap-item">
            <View className="flex-1">
              <Text className="text-[13px] font-semibold text-muted-foreground">{`Next meal · ${slot.label}`}</Text>
              <Text className="text-[28px] font-bold text-foreground" style={{ letterSpacing: -0.5, fontVariant: ["tabular-nums"] }}>
                {formatClock(slot.time)}
              </Text>
              {idea ? <Text className="text-[15px] text-foreground">{idea.name}</Text> : null}
            </View>
            {photo ? (
              <Image
                source={photo}
                accessibilityLabel={idea?.name}
                contentFit="cover"
                style={{ width: 84, height: 84, borderRadius: 42, borderWidth: 1, borderColor: theme.border }}
              />
            ) : null}
          </View>
          <View className="mt-item flex-row items-center gap-stack">
            {idea ? (
              <>
                <Chip color={theme.accent2}>{`${formatKcal(idea.calories)} kcal`}</Chip>
                <Chip color={theme.accent3}>{`Protein ${Math.round(idea.protein)} g`}</Chip>
              </>
            ) : null}
            <View className="flex-1" />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open the meal plan to log this meal"
              onPress={() => router.push("/meal-guide")}
              className="min-h-[44px] flex-row items-center gap-inline rounded-full bg-primary pl-inset pr-item active:opacity-80"
            >
              <Text className="text-[15px] font-bold text-primary-foreground">Log</Text>
              <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={theme.primaryForeground} />
            </Pressable>
          </View>
        </Panel>
      ) : null}

      {day && day.habitCount > 0 ? (
        <Panel className="mt-stack p-inset">
          <Text accessibilityRole="header" className="text-[17px] font-bold text-foreground">
            This week
          </Text>
          <View className="mt-item flex-row justify-between" accessibilityLabel="Last seven days">
            {day.week.map((d, i) => {
              const today = i === day.week.length - 1;
              const value = today ? summary.percent : d.percent;
              return (
                <View
                  key={d.date}
                  className="items-center gap-inline"
                  accessible
                  accessibilityLabel={`${d.date}: ${value === null ? "nothing scheduled" : `${value} percent`}`}
                >
                  <View
                    className="h-[64px] w-[30px] justify-end overflow-hidden rounded-full bg-muted"
                    style={today ? { borderWidth: 1.5, borderColor: theme.primary } : undefined}
                  >
                    <View
                      style={{
                        height: `${value ?? 0}%`,
                        borderRadius: 15,
                        backgroundColor: theme.primary,
                        opacity: today || value === 100 ? 1 : 0.6,
                      }}
                    />
                  </View>
                  <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                    {value === null ? "–" : `${value}%`}
                  </Text>
                  <Text className={today ? "text-[13px] font-bold text-primary" : "text-[13px] font-semibold text-foreground"}>
                    {DAY_LETTERS[weekdayOf(d.date)]}
                  </Text>
                </View>
              );
            })}
          </View>
        </Panel>
      ) : null}

      {!day && !failed ? (
        <View className="mt-group">
          <RowsSkeleton />
        </View>
      ) : null}
      {failed && !day ? <LoadFailed what="today" onRetry={() => void load()} /> : null}
    </View>
  );

  const empty =
    day && day.items.length === 0 ? (
      <View className="mt-group items-start gap-item">
        <Text className="text-[17px] text-foreground">
          {day.habitCount === 0
            ? "Your habits for the day will show up here."
            : "No habits are scheduled for today."}
        </Text>
        <Button onPress={() => router.push("/habit")}>{day.habitCount === 0 ? "Add your first habit" : "Add a habit"}</Button>
      </View>
    ) : undefined;

  return (
    <View className="flex-1 bg-background">
      {/* The accent's light falling from the top of the screen; decoration only. */}
      <LinearGradient
        pointerEvents="none"
        colors={[`${theme.primary}26`, `${theme.primary}00`]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: 320 }}
      />
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.habit.id}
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
          <View className="mb-item mt-group flex-row items-baseline justify-between">
            <Text accessibilityRole="header" className="text-[17px] font-bold text-foreground">
              {section.title}
            </Text>
            <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
              {`${section.data.filter((i) => i.log?.status === "completed").length} of ${section.data.length} done`}
            </Text>
          </View>
        )}
        ItemSeparatorComponent={() => <View className="h-stack" />}
        renderItem={({ item }) => {
          const { habit, log } = item;
          const state = log?.status === "completed" || log?.status === "in_progress" || log?.status === "skipped" ? log.status : "pending";
          const measured = habit.trackingType === "number" || habit.trackingType === "duration";
          const target = targetLabel(habit);
          const color = life.hue(habit.color);
          const progress = state === "completed" ? 1 : state === "skipped" ? 0 : Math.min(1, (log?.value ?? 0) / habit.target);
          const detail =
            state === "skipped"
              ? "Skipped today"
              : measured && target
                ? `${formatAmount(log?.value ?? 0)} of ${target}`
                : state === "completed"
                  ? "Done"
                  : "To do";
          return (
            <Panel className="overflow-hidden">
              <View className="min-h-[68px] flex-row items-center gap-stack py-stack pl-item pr-stack">
                <Pressable
                  className="min-h-[44px] flex-1 flex-row items-center gap-item active:opacity-70"
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${habit.name}`}
                  onPress={() => router.push({ pathname: "/habit", params: { id: habit.id } })}
                >
                  <View
                    className="h-[44px] w-[44px] items-center justify-center rounded-full"
                    style={{ backgroundColor: `${color}26`, borderWidth: 1, borderColor: `${color}66` }}
                  >
                    <SymbolView {...symbolProps(habitSymbol(habit))} size={22} tintColor={color} />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text
                      className={state === "skipped" ? "text-[17px] font-semibold text-muted-foreground" : "text-[17px] font-semibold text-foreground"}
                      style={state === "completed" ? { textDecorationLine: "line-through" } : undefined}
                    >
                      {habit.name}
                    </Text>
                    <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                      {detail}
                    </Text>
                  </View>
                </Pressable>
                {measured && state !== "completed" && state !== "skipped" ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${formatAmount(stepFor(habit))} to ${habit.name}`}
                    onPress={() => addStep(item)}
                    className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-muted px-item active:opacity-70"
                  >
                    <Text className="text-[15px] font-semibold text-foreground">{`+${formatAmount(stepFor(habit))}`}</Text>
                  </Pressable>
                ) : null}
                {state === "pending" ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Skip ${habit.name} today`}
                    onPress={() => void write(item, { status: "skipped", value: 0, note: null })}
                    className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-70"
                  >
                    <Text className="text-[15px] text-muted-foreground">Skip</Text>
                  </Pressable>
                ) : null}
                {state === "skipped" || state === "in_progress" ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Reset ${habit.name} for today`}
                    onPress={() => void write(item, null)}
                    className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-70"
                  >
                    <Text className="text-[15px] text-muted-foreground">Reset</Text>
                  </Pressable>
                ) : null}
                <HabitCheck
                  state={state}
                  color={color}
                  progress={(log?.value ?? 0) / habit.target}
                  label={state === "completed" ? `${habit.name}, done. Undo` : `Mark ${habit.name} done`}
                  onPress={() => void complete(item)}
                />
              </View>
              {/* How far along this habit is, along the card's bottom edge. */}
              <View className="h-[3px] bg-muted">
                <View style={{ width: `${Math.round(progress * 100)}%`, height: 3, backgroundColor: color }} />
              </View>
            </Panel>
          );
        }}
      />
      <TabActionFab action={tabAction} />
    </View>
  );
}

/** The raised surface every block on this screen sits on. */
function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <View className={`rounded-card border-hairline border-border bg-card ${className ?? ""}`}>{children}</View>;
}

function Legend({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View className="flex-row items-center gap-stack">
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text className="flex-1 text-[13px] text-muted-foreground">{label}</Text>
      <Text className="text-[13px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
    </View>
  );
}

function Tile({
  symbol,
  tint,
  label,
  value,
  unit,
  onPress,
}: {
  symbol: ReactNode;
  tint: string;
  label: string;
  value: string;
  unit: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value} ${unit}`.trim()}
      onPress={onPress}
      className="min-h-[44px] flex-1 rounded-card border-hairline border-border bg-card p-item active:opacity-80"
    >
      <View className="h-[36px] w-[36px] items-center justify-center rounded-full" style={{ backgroundColor: `${tint}26` }}>
        {symbol}
      </View>
      <Text className="mt-stack text-[13px] text-muted-foreground">{label}</Text>
      <View className="flex-row flex-wrap items-baseline gap-inline">
        <Text className="text-[17px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {value}
        </Text>
        {unit ? <Text className="text-[13px] text-muted-foreground">{unit}</Text> : null}
      </View>
    </Pressable>
  );
}

function Chip({ color, children }: { color: string; children: string }) {
  return (
    <View className="rounded-full px-item py-inline" style={{ backgroundColor: `${color}1f`, borderWidth: 1, borderColor: `${color}55` }}>
      <Text className="text-[13px] font-semibold" style={{ color }}>
        {children}
      </Text>
    </View>
  );
}
