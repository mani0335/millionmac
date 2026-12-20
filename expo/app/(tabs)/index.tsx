import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { Platform, Pressable, SectionList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { HabitCheck } from "@/components/HabitCheck";
import { ProgressRing } from "@/components/native";
import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { TabActionFab } from "@/components/tab-action";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getDay, getProfile, setHabitLog, type GetDayOutput } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import {
  DAY_LETTERS,
  dayMessage,
  formatAmount,
  localDate,
  stepFor,
  targetLabel,
  TIMES_OF_DAY,
  useLifeColors,
  weekdayOf,
} from "@/lib/lifeos";
import { readable } from "@/lib/layout";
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

  const header = (
    <View>
      <Text className="text-[15px] text-muted-foreground">{dateLine}</Text>
      <Text accessibilityRole="header" className="text-[28px] font-bold text-foreground">
        {name ? `${greeting}, ${name.split(" ")[0]}` : greeting}
      </Text>

      {day ? (
        <View className="mt-group flex-row items-center gap-margin">
          <ProgressRing
            size={132}
            stroke={12}
            progress={summary.percent === null ? 0 : summary.percent / 100}
            label={summary.percent === null ? "–" : `${summary.percent}%`}
            caption={summary.percent === null ? "no habits today" : "of today"}
            accessibilityLabel={
              summary.percent === null ? "Nothing scheduled today" : `${summary.percent} percent of today's habits done`
            }
          />
          <View className="flex-1 gap-stack">
            <Count label="Done" value={summary.completed} color={life.done} />
            <Count label="In progress" value={summary.inProgress} color={life.inProgress} />
            <Count label="To do" value={summary.pending} color={theme.primary} />
            <Count label="Skipped" value={summary.skipped} color={life.skipped} />
          </View>
        </View>
      ) : null}

      {day ? (
        <View className="mt-margin">
          <Text className="text-[17px] text-foreground">{dayMessage(summary)}</Text>
          <Text className="mt-inline text-[15px] text-muted-foreground">
            {day.streak.current > 0
              ? `${day.streak.current}-day streak`
              : day.streak.longest > 0
                ? `Best streak ${day.streak.longest} days`
                : "Complete every habit in a day to start a streak"}
          </Text>
        </View>
      ) : null}

      {day && day.habitCount > 0 ? (
        <View className="mt-group flex-row items-end justify-between" accessibilityLabel="Last seven days">
          {day.week.map((d, i) => {
            const today = i === day.week.length - 1;
            const pct = today ? summary.percent : d.percent;
            return (
              <View key={d.date} className="items-center gap-stack" accessibilityLabel={`${d.date}: ${pct ?? "nothing scheduled"}`}>
                <View className="h-[48px] w-[28px] justify-end overflow-hidden rounded-[8px] bg-muted">
                  <View
                    style={{
                      height: `${pct ?? 0}%`,
                      backgroundColor: pct === 100 ? life.done : theme.primary,
                      opacity: today ? 1 : 0.7,
                    }}
                  />
                </View>
                <Text className={today ? "text-[13px] font-semibold text-foreground" : "text-[13px] text-muted-foreground"}>
                  {DAY_LETTERS[weekdayOf(d.date)]}
                </Text>
              </View>
            );
          })}
        </View>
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
          <Text accessibilityRole="header" className="mb-stack mt-group text-[15px] font-semibold text-muted-foreground">
            {section.title}
          </Text>
        )}
        ItemSeparatorComponent={() => <View className="ml-[56px] h-hairline bg-border" />}
        renderItem={({ item }) => {
          const { habit, log } = item;
          const state = log?.status === "completed" || log?.status === "in_progress" || log?.status === "skipped" ? log.status : "pending";
          const measured = habit.trackingType === "number" || habit.trackingType === "duration";
          const target = targetLabel(habit);
          const color = life.hue(habit.color);
          const detail =
            state === "skipped"
              ? "Skipped today"
              : measured && target
                ? `${formatAmount(log?.value ?? 0)} of ${target}`
                : null;
          return (
            <View className="min-h-[60px] flex-row items-center gap-item">
              <HabitCheck
                state={state}
                color={color}
                progress={(log?.value ?? 0) / habit.target}
                label={state === "completed" ? `${habit.name}, done. Undo` : `Mark ${habit.name} done`}
                onPress={() => void complete(item)}
              />
              <Pressable
                className="min-h-[44px] flex-1 justify-center active:opacity-70"
                accessibilityRole="button"
                accessibilityLabel={`Edit ${habit.name}`}
                onPress={() => router.push({ pathname: "/habit", params: { id: habit.id } })}
              >
                <Text
                  className={state === "completed" || state === "skipped" ? "text-[17px] text-muted-foreground" : "text-[17px] text-foreground"}
                  style={state === "completed" ? { textDecorationLine: "line-through" } : undefined}
                >
                  {habit.name}
                </Text>
                {detail ? <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{detail}</Text> : null}
              </Pressable>
              {measured && state !== "completed" && state !== "skipped" ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${formatAmount(stepFor(habit))} to ${habit.name}`}
                  onPress={() => addStep(item)}
                  className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control bg-muted px-item active:opacity-70"
                >
                  <Text className="text-[15px] font-semibold text-foreground">{`+${formatAmount(stepFor(habit))}`}</Text>
                </Pressable>
              ) : null}
              {state === "pending" ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Skip ${habit.name} today`}
                  onPress={() => void write(item, { status: "skipped", value: 0, note: null })}
                  className="min-h-[44px] min-w-[44px] items-center justify-center px-stack active:opacity-70"
                >
                  <Text className="text-[15px] text-muted-foreground">Skip</Text>
                </Pressable>
              ) : null}
              {state === "skipped" || state === "in_progress" ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Reset ${habit.name} for today`}
                  onPress={() => void write(item, null)}
                  className="min-h-[44px] min-w-[44px] items-center justify-center px-stack active:opacity-70"
                >
                  <Text className="text-[15px] text-muted-foreground">Reset</Text>
                </Pressable>
              ) : null}
            </View>
          );
        }}
      />
      <TabActionFab action={tabAction} />
    </View>
  );
}

function Count({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View className="flex-row items-center gap-stack">
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text className="flex-1 text-[15px] text-muted-foreground">{label}</Text>
      <Text className="text-[17px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
    </View>
  );
}
