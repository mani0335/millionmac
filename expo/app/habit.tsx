import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SegmentedControl } from "@/components/native";
import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createHabit, deleteHabit, listHabits, updateHabit } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { DAY_LETTERS, HABIT_COLORS, type HabitColor, localDate, TIMES_OF_DAY, useLifeColors } from "@/lib/lifeos";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Tracking = "check" | "number" | "duration";
type Schedule = "daily" | "weekdays" | "weekends" | "custom";
type TimeOfDay = (typeof TIMES_OF_DAY)[number]["value"];
type Status = "active" | "paused" | "archived";

const CATEGORIES = ["Health", "Learning", "Mind", "Work", "General"];

export default function HabitScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = typeof id === "string" && id.length > 0;
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const life = useLifeColors();
  const toast = useToast();

  const [loaded, setLoaded] = useState(!editing);
  const [loadFailed, setLoadFailed] = useState(false);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [category, setCategory] = useState("General");
  const [color, setColor] = useState<HabitColor>("blue");
  const [tracking, setTracking] = useState<Tracking>("check");
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("");
  const [schedule, setSchedule] = useState<Schedule>("daily");
  const [days, setDays] = useState<number[]>([1, 3, 5]);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("morning");
  const [status, setStatus] = useState<Status>("active");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = async () => {
    setLoadFailed(false);
    try {
      const { habits } = await listHabits();
      const h = habits.find((x) => x.id === id);
      if (!h) {
        setLoadFailed(true);
        return;
      }
      setName(h.name);
      setNotes(h.description ?? "");
      setCategory(h.category);
      if (h.color !== "__unknown__") setColor(h.color);
      if (h.trackingType !== "__unknown__") setTracking(h.trackingType);
      setTarget(h.trackingType === "check" ? "" : String(h.target));
      setUnit(h.unit ?? "");
      if (h.scheduleType !== "__unknown__") setSchedule(h.scheduleType);
      if (h.scheduleDays.length) setDays(h.scheduleDays);
      if (h.timeOfDay !== "__unknown__") setTimeOfDay(h.timeOfDay);
      if (h.status !== "__unknown__") setStatus(h.status);
      setLoaded(true);
    } catch {
      setLoadFailed(true);
    }
  };

  useEffect(() => {
    if (editing) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const save = async () => {
    const cleanName = name.trim();
    if (!cleanName) return setError("Give the habit a name.");
    // Accept "3,5", "90 min" and the like: keep the number.
    const amount = tracking === "check" ? 1 : Number.parseFloat(target.replace(",", "."));
    if (tracking !== "check" && !(amount > 0)) {
      return setError(tracking === "duration" ? "Enter how many minutes, for example 15." : "Enter a target amount, for example 20.");
    }
    if (schedule === "custom" && days.length === 0) return setError("Choose at least one day.");
    setError(null);
    setSaving(true);
    const fields = {
      name: cleanName,
      description: notes.trim() || null,
      category: category.trim() || "General",
      color,
      trackingType: tracking,
      target: amount,
      unit: tracking === "number" ? unit.trim() || null : tracking === "duration" ? "min" : null,
      scheduleType: schedule,
      scheduleDays: schedule === "custom" ? days : [],
      timeOfDay,
    };
    try {
      if (editing) await updateHabit({ id, ...fields });
      else await createHabit({ ...fields, startDate: localDate() });
      success();
      toast.show({ message: editing ? "Habit saved" : `${cleanName} added`, symbol: "checkmark.circle.fill" });
      router.back();
    } catch {
      setError("Couldn't save the habit. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (next: Status) => {
    if (!editing) return;
    const before = status;
    setStatus(next);
    try {
      await updateHabit({ id, status: next });
      toast.show({
        message: next === "active" ? "Habit resumed" : next === "paused" ? "Habit paused" : "Habit archived",
        action: { label: "Undo", onPress: () => void updateHabit({ id, status: before }).then(() => setStatus(before)).catch(() => {}) },
      });
      if (next === "archived") router.back();
    } catch {
      setStatus(before);
      setError("Couldn't update the habit. Try again.");
    }
  };

  const remove = async () => {
    if (!editing) return;
    try {
      await deleteHabit({ id });
      toast.show({ message: "Habit deleted" });
      router.back();
    } catch {
      setError("Couldn't delete the habit. Try again.");
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          padding: space.margin,
          paddingBottom: insets.bottom + space.group,
          gap: space.group,
        }}
      >
        {!loaded ? (
          loadFailed ? (
            <LoadFailed what="this habit" onRetry={() => void load()} />
          ) : (
            <RowsSkeleton rows={4} />
          )
        ) : (
          <>
            <View className="gap-item">
              <Input
                value={name}
                onChangeText={setName}
                placeholder="Habit name, e.g. Read"
                accessibilityLabel="Habit name"
                autoFocus={!editing}
                maxLength={80}
                returnKeyType="done"
              />
              <View className="flex-row gap-stack">
                {HABIT_COLORS.map((c) => (
                  <Pressable
                    key={c}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: color === c }}
                    accessibilityLabel={`${c} colour`}
                    onPress={() => setColor(c)}
                    className="min-h-[44px] min-w-[44px] items-center justify-center"
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: life.hue(c),
                        borderWidth: color === c ? 3 : 0,
                        borderColor: theme.foreground,
                      }}
                    />
                  </Pressable>
                ))}
              </View>
            </View>

            <Field label="How you track it">
              <SegmentedControl<Tracking>
                value={tracking}
                onChange={setTracking}
                options={[
                  { label: "Checkbox", value: "check" },
                  { label: "Amount", value: "number" },
                  { label: "Minutes", value: "duration" },
                ]}
              />
              {tracking !== "check" ? (
                <View className="flex-row gap-item">
                  <Input
                    className="min-w-0 flex-1"
                    value={target}
                    onChangeText={setTarget}
                    keyboardType="decimal-pad"
                    placeholder={tracking === "duration" ? "Minutes a day, e.g. 15" : "Daily target, e.g. 20"}
                    accessibilityLabel="Daily target"
                  />
                  {tracking === "number" ? (
                    <Input
                      className="min-w-0 flex-1"
                      value={unit}
                      onChangeText={setUnit}
                      placeholder="Unit, e.g. pages"
                      accessibilityLabel="Unit"
                      autoCapitalize="none"
                      maxLength={20}
                    />
                  ) : null}
                </View>
              ) : null}
            </Field>

            <Field label="When">
              <SegmentedControl<Schedule>
                value={schedule}
                onChange={setSchedule}
                options={[
                  { label: "Every day", value: "daily" },
                  { label: "Weekdays", value: "weekdays" },
                  { label: "Weekends", value: "weekends" },
                  { label: "Pick days", value: "custom" },
                ]}
              />
              {schedule === "custom" ? (
                <View className="flex-row justify-between">
                  {DAY_LETTERS.map((letter, d) => {
                    const on = days.includes(d);
                    return (
                      <Pressable
                        key={d}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        accessibilityLabel={["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d]}
                        onPress={() => setDays((prev) => (on ? prev.filter((x) => x !== d) : [...prev, d]))}
                        className={cn("min-h-[44px] min-w-[44px] items-center justify-center rounded-full", on ? "bg-primary" : "bg-muted")}
                      >
                        <Text className={on ? "font-semibold text-primary-foreground" : "text-foreground"}>{letter}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
              <SegmentedControl<TimeOfDay> value={timeOfDay} onChange={setTimeOfDay} options={TIMES_OF_DAY.map((t) => ({ label: t.label, value: t.value }))} />
            </Field>

            <Field label="Category">
              <View className="flex-row flex-wrap gap-stack">
                {CATEGORIES.map((c) => {
                  const on = category === c;
                  return (
                    <Pressable
                      key={c}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      onPress={() => setCategory(c)}
                      className={cn("min-h-[44px] items-center justify-center rounded-full px-4", on ? "bg-primary" : "bg-muted")}
                    >
                      <Text className={on ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] text-foreground"}>{c}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Input value={notes} onChangeText={setNotes} placeholder="Notes (optional)" accessibilityLabel="Notes" multiline maxLength={500} />
            </Field>

            <View className="gap-item">
              {error ? <Text className="text-[15px] text-destructive">{error}</Text> : null}
              <Button className="min-h-[52px]" disabled={saving} onPress={() => void save()}>
                {saving ? "Saving…" : editing ? "Save changes" : "Add habit"}
              </Button>
            </View>

            {editing ? (
              <View className="gap-stack">
                {status === "active" ? (
                  <Button variant="tinted" onPress={() => void changeStatus("paused")}>
                    Pause habit
                  </Button>
                ) : (
                  <Button variant="tinted" onPress={() => void changeStatus("active")}>
                    {status === "archived" ? "Restore habit" : "Resume habit"}
                  </Button>
                )}
                {status !== "archived" ? (
                  <Button variant="ghost" onPress={() => void changeStatus("archived")}>
                    Archive (keeps its history)
                  </Button>
                ) : null}
                <View className="mt-group">
                  {confirmDelete ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => void remove()}
                      className="min-h-[44px] items-center justify-center rounded-control bg-destructive px-4 active:opacity-80"
                    >
                      <Text className="font-semibold text-destructive-foreground">Delete forever, with its history</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setConfirmDelete(true)}
                      className="min-h-[44px] items-center justify-center active:opacity-70"
                    >
                      <Text className="text-destructive">Delete habit…</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="gap-item">
      <Text accessibilityRole="header" className="text-[15px] font-semibold text-muted-foreground">
        {label}
      </Text>
      {children}
    </View>
  );
}
