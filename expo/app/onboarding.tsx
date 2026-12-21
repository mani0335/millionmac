import { Redirect, router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChoiceChip } from "@/components/ChoiceChip";
import { DateField, SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createHabit, getProfile, updateProfile } from "@/lib/api.gen";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import {
  FOCUS_AREAS,
  type HabitColor,
  type HabitIdea,
  ideasFor,
  localDate,
  TIMES_OF_DAY,
} from "@/lib/lifeos";
import { markOnboarded } from "@/lib/onboarding";
import { useSession } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";
import { cn } from "@/lib/utils";

type TimeOfDay = (typeof TIMES_OF_DAY)[number]["value"];
type Tracking = "check" | "number" | "duration";
type Schedule = "daily" | "weekdays" | "weekends";

const STEPS = 4;

const two = (n: number) => String(n).padStart(2, "0");
const toDate = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  d.setHours(h ?? 0, m ?? 0, 0, 0);
  return d;
};
const toTime = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;

const ideaLabel = (idea: HabitIdea) =>
  idea.trackingType === "check"
    ? idea.name
    : `${idea.name} · ${idea.target} ${idea.unit ?? ""}`.trim();

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session, loading } = useSession();
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Saved answers are read first, so nothing typed on an earlier visit is overwritten by a default.
  const [ready, setReady] = useState(false);
  // The habit already created in this visit, so a retry after a failed save never adds it twice.
  const createdHabit = useRef<string | null>(null);

  // Profile
  const [name, setName] = useState("");
  const [wake, setWake] = useState("07:00");
  const [sleep, setSleep] = useState("23:00");
  const [peak, setPeak] = useState<TimeOfDay>("morning");
  const [focus, setFocus] = useState<string[]>([]);

  // First habit
  const [habitName, setHabitName] = useState("");
  const [color, setColor] = useState<HabitColor>("blue");
  const [category, setCategory] = useState("General");
  const [tracking, setTracking] = useState<Tracking>("check");
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("");
  const [schedule, setSchedule] = useState<Schedule>("daily");

  // Anything saved on an earlier visit is already filled in.
  useEffect(() => {
    if (!session) return;
    let live = true;
    getProfile()
      .then((p) => {
        if (!live) return;
        if (p.fullName) setName((v) => v || (p.fullName ?? ""));
        if (p.wakeTime) setWake(p.wakeTime);
        if (p.sleepTime) setSleep(p.sleepTime);
        if (p.peakTime && p.peakTime !== "__unknown__") setPeak(p.peakTime);
        if (p.focusAreas.length) setFocus((v) => (v.length ? v : p.focusAreas));
      })
      .catch(() => {})
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, [session]);

  const ideas = useMemo(() => ideasFor(focus), [focus]);

  if (!loading && !session) return <Redirect href="/sign-in" />;

  const profileFields = () => ({
    fullName: name.trim() || null,
    timezone,
    wakeTime: wake,
    sleepTime: sleep,
    peakTime: peak,
    focusAreas: focus,
  });

  const next = () => {
    setError(null);
    // Keep what was entered so far, so leaving and coming back loses nothing.
    void updateProfile(profileFields()).catch(() => {});
    setStep((s) => Math.min(STEPS - 1, s + 1));
  };

  const pickIdea = (idea: HabitIdea) => {
    tick();
    setError(null);
    setHabitName(idea.name);
    setColor(idea.color);
    setCategory(FOCUS_AREAS.find((f) => f.value === idea.focus)?.category ?? "General");
    setTracking(idea.trackingType);
    setTarget(idea.trackingType === "check" ? "" : String(idea.target));
    setUnit(idea.trackingType === "number" ? (idea.unit ?? "") : "");
  };

  const finish = async (withHabit: boolean) => {
    const cleanName = habitName.trim();
    const amount = tracking === "check" ? 1 : Number.parseFloat(target.replace(",", "."));
    if (withHabit) {
      if (!cleanName) return setError("Pick an idea above or give your habit a name.");
      if (tracking !== "check" && !(amount > 0)) {
        return setError(
          tracking === "duration"
            ? "Enter how many minutes, for example 15."
            : "Enter a target amount, for example 20.",
        );
      }
    }
    setError(null);
    setBusy(true);
    try {
      const habit = {
        name: cleanName,
        description: null,
        category,
        color,
        trackingType: tracking,
        target: amount,
        unit: tracking === "number" ? unit.trim() || null : tracking === "duration" ? "min" : null,
        scheduleType: schedule,
        scheduleDays: [],
        timeOfDay: peak,
        startDate: localDate(),
      };
      const habitKey = JSON.stringify(habit);
      if (withHabit && createdHabit.current !== habitKey) {
        await createHabit(habit);
        createdHabit.current = habitKey;
      }
      // Skipping keeps only what earlier steps already saved; finishing saves every answer.
      await updateProfile(
        withHabit ? { ...profileFields(), onboarded: true } : { timezone, onboarded: true },
      );
      markOnboarded();
      if (withHabit) {
        success();
        toast.show({ message: `${cleanName} added`, symbol: "checkmark.circle.fill" });
      }
      router.replace("/");
    } catch {
      setError("Couldn't save. Check your connection and try again.");
      setBusy(false);
    }
  };

  const last = step === STEPS - 1;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="bg-background"
    >
      <View
        style={{
          ...readable,
          paddingTop: insets.top + space.stack,
          paddingHorizontal: space.margin,
        }}
        className="flex-row items-center gap-inset"
      >
        <View
          className="flex-1 flex-row gap-inline"
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Step ${step + 1} of ${STEPS}`}
        >
          {Array.from({ length: STEPS }, (_, i) => (
            <View
              key={i}
              className={cn("h-[4px] flex-1 rounded-full", i <= step ? "bg-primary" : "bg-muted")}
            />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip setup"
          disabled={busy || !ready}
          onPress={() => void finish(false)}
          className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-70"
        >
          <Text className="text-[15px] text-muted-foreground">Skip</Text>
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: space.group,
          paddingBottom: space.group,
          gap: space.group,
        }}
      >
        {step === 0 ? (
          <>
            <Heading
              title="Welcome to MILLIONmac"
              body="A minute of setup, then your first day. What should we call you?"
            />
            <Input
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              accessibilityLabel="Your name"
              textContentType="name"
              autoComplete="name"
              autoCapitalize="words"
              returnKeyType="next"
              maxLength={80}
              onSubmitEditing={next}
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Heading
              title={name.trim() ? `Your day, ${name.trim().split(/\s+/)[0]}` : "Your day"}
              body="MILLIONmac plans around when you're awake and when you do your best work."
            />
            <Card className="px-inset py-stack">
              <DateField
                label="Wake up"
                mode="time"
                value={toDate(wake)}
                onChange={(d) => setWake(toTime(d))}
              />
              <View className="h-hairline bg-border" />
              <DateField
                label="Bedtime"
                mode="time"
                value={toDate(sleep)}
                onChange={(d) => setSleep(toTime(d))}
              />
            </Card>
            <Field label="When you're at your best">
              <SegmentedControl<TimeOfDay>
                value={peak}
                onChange={setPeak}
                options={TIMES_OF_DAY.map((t) => ({ label: t.label, value: t.value }))}
              />
            </Field>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Heading
              title="What do you want more of?"
              body="Choose any that fit. You can change them later."
            />
            <View className="flex-row flex-wrap gap-stack">
              {FOCUS_AREAS.map((f) => {
                const on = focus.includes(f.value);
                return (
                  <ChoiceChip
                    key={f.value}
                    role="checkbox"
                    label={f.label}
                    selected={on}
                    onPress={() => {
                      tick();
                      setFocus((prev) =>
                        on ? prev.filter((x) => x !== f.value) : [...prev, f.value],
                      );
                    }}
                  />
                );
              })}
            </View>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Heading
              title="Your first habit"
              body="Start with one small thing you can do today. Pick an idea or write your own."
            />
            <View className="flex-row flex-wrap gap-stack">
              {ideas.map((idea) => (
                <ChoiceChip
                  key={idea.name}
                  label={ideaLabel(idea)}
                  selected={habitName.trim() === idea.name}
                  onPress={() => pickIdea(idea)}
                />
              ))}
            </View>
            <View className="gap-item">
              <Input
                value={habitName}
                onChangeText={setHabitName}
                placeholder="Habit name, e.g. Read"
                accessibilityLabel="Habit name"
                maxLength={80}
                returnKeyType="done"
              />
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
                    placeholder={
                      tracking === "duration" ? "Minutes a day, e.g. 15" : "Daily target, e.g. 20"
                    }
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
            </View>
            <Field label="When">
              <SegmentedControl<Schedule>
                value={schedule}
                onChange={setSchedule}
                options={[
                  { label: "Every day", value: "daily" },
                  { label: "Weekdays", value: "weekdays" },
                  { label: "Weekends", value: "weekends" },
                ]}
              />
            </Field>
          </>
        ) : null}
      </ScrollView>

      <View
        style={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: space.stack,
          paddingBottom: insets.bottom + space.item,
        }}
        className="gap-stack"
      >
        {error ? <Text className="text-[15px] text-destructive">{error}</Text> : null}
        <View className="flex-row gap-item">
          {step > 0 ? (
            <Button
              variant="tinted"
              className="min-h-[52px]"
              disabled={busy}
              onPress={() => {
                setError(null);
                setStep((s) => s - 1);
              }}
            >
              Back
            </Button>
          ) : null}
          <Button
            className="min-h-[52px] flex-1"
            disabled={busy || !ready}
            onPress={() => (last ? void finish(true) : next())}
          >
            {busy ? "One moment…" : last ? "Add habit and start" : "Continue"}
          </Button>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Heading({ title, body }: { title: string; body: string }) {
  return (
    <View className="gap-stack">
      <Text
        accessibilityRole="header"
        className="text-[28px] font-bold text-foreground"
        style={{ lineHeight: 34 }}
      >
        {title}
      </Text>
      <Text className="text-[17px] text-muted-foreground">{body}</Text>
    </View>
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
