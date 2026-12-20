import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChoiceChip } from "@/components/ChoiceChip";
import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getProfile, updateProfile } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

const LIFESTYLES = [
  { value: "corporate", label: "Corporate employee" },
  { value: "day_shift", label: "Day shift" },
  { value: "night_shift", label: "Night shift" },
  { value: "rotational_shift", label: "Rotating shifts" },
  { value: "work_from_home", label: "Work from home" },
  { value: "college_student", label: "College student" },
  { value: "engineering_student", label: "Engineering student" },
  { value: "exam_student", label: "Exam preparation" },
  { value: "freelancer", label: "Freelancer" },
  { value: "self_employed", label: "Self-employed" },
  { value: "other", label: "Other" },
] as const;
const ACTIVITY = [
  { value: "sedentary", label: "Mostly sitting", detail: "Desk work, little exercise" },
  { value: "light", label: "Lightly active", detail: "Exercise 1 to 3 days a week" },
  { value: "moderate", label: "Moderately active", detail: "Exercise 3 to 5 days a week" },
  { value: "active", label: "Very active", detail: "Hard exercise 6 to 7 days a week" },
  { value: "very_active", label: "Extremely active", detail: "Physical job or training twice a day" },
] as const;
const GOALS = [
  { value: "lose", label: "Lose weight" },
  { value: "maintain", label: "Keep my weight" },
  { value: "muscle", label: "Build muscle" },
  { value: "gain", label: "Gain weight" },
  { value: "general", label: "General fitness" },
] as const;
const DIETS = [
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "non_vegetarian", label: "Non-vegetarian" },
  { value: "mixed", label: "Mixed" },
] as const;
const SEXES = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
] as const;

type Lifestyle = (typeof LIFESTYLES)[number]["value"];
type Activity = (typeof ACTIVITY)[number]["value"];
type Goal = (typeof GOALS)[number]["value"];
type Diet = (typeof DIETS)[number]["value"];
type Sex = (typeof SEXES)[number]["value"];

const known = <T extends string>(list: readonly { value: T }[], v: string | null): T | null =>
  list.some((x) => x.value === v) ? (v as T) : null;
// Accept "72,5", "72.5 kg" and the like: keep the number.
const parse = (text: string): number | null => {
  const n = Number.parseFloat(text.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
const show = (n: number | null) => (n === null ? "" : String(n));

export default function BodyScreen() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const toast = useToast();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [lifestyle, setLifestyle] = useState<Lifestyle | null>(null);
  const [age, setAge] = useState("");
  const [sex, setSex] = useState<Sex | null>(null);
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [targetWeight, setTargetWeight] = useState("");
  const [activity, setActivity] = useState<Activity | null>(null);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [diet, setDiet] = useState<Diet | null>(null);
  const [allergies, setAllergies] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const p = await getProfile();
      setLifestyle(known(LIFESTYLES, p.lifestyle));
      setAge(show(p.age));
      setSex(known(SEXES, p.sex));
      setHeight(show(p.heightCm));
      setWeight(show(p.weightKg));
      setTargetWeight(show(p.targetWeightKg));
      setActivity(known(ACTIVITY, p.activityLevel));
      setGoal(known(GOALS, p.fitnessGoal));
      setDiet(known(DIETS, p.dietPreference));
      setAllergies(p.allergies ?? "");
      setLoaded(true);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    const a = age.trim() ? parse(age) : null;
    const h = height.trim() ? parse(height) : null;
    const w = weight.trim() ? parse(weight) : null;
    const t = targetWeight.trim() ? parse(targetWeight) : null;
    if (age.trim() && (a === null || !Number.isInteger(a) || a < 13 || a > 100)) return setError("Enter your age in whole years, between 13 and 100.");
    if (height.trim() && (h === null || h < 90 || h > 250)) return setError("Enter your height in centimetres, for example 170.");
    if (weight.trim() && (w === null || w < 25 || w > 350)) return setError("Enter your weight in kilograms, for example 68.");
    if (targetWeight.trim() && (t === null || t < 25 || t > 350)) return setError("Enter your target weight in kilograms, for example 64.");
    setError(null);
    setSaving(true);
    try {
      await updateProfile({
        lifestyle,
        age: a,
        sex,
        heightCm: h,
        weightKg: w,
        targetWeightKg: t,
        activityLevel: activity,
        fitnessGoal: goal,
        dietPreference: diet,
        allergies: allergies.trim() || null,
      });
      toast.show({ message: "Details saved", symbol: "checkmark.circle.fill" });
      router.back();
    } catch {
      setError("Couldn't save. Check your connection and try again.");
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group, gap: space.group }}
      >
        {!loaded ? (
          failed ? (
            <LoadFailed what="your details" onRetry={() => void load()} />
          ) : (
            <RowsSkeleton rows={5} />
          )
        ) : (
          <>
            <Field label="Your lifestyle">
              <View className="flex-row flex-wrap gap-stack">
                {LIFESTYLES.map((l) => (
                  <ChoiceChip key={l.value} label={l.label} selected={lifestyle === l.value} onPress={() => setLifestyle(l.value)} />
                ))}
              </View>
            </Field>

            <Field label="About you">
              <Labeled label="Age (years)">
                <Input value={age} onChangeText={setAge} keyboardType="number-pad" placeholder="e.g. 27" accessibilityLabel="Age in years" maxLength={3} />
              </Labeled>
              <Labeled label="Height (cm)">
                <Input value={height} onChangeText={setHeight} keyboardType="decimal-pad" placeholder="e.g. 170" accessibilityLabel="Height in centimetres" maxLength={6} />
              </Labeled>
              <View className="flex-row gap-item">
                <Labeled label="Weight (kg)" className="flex-1">
                  <Input value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="e.g. 68" accessibilityLabel="Weight in kilograms" maxLength={6} />
                </Labeled>
                <Labeled label="Target weight (kg)" className="flex-1">
                  <Input value={targetWeight} onChangeText={setTargetWeight} keyboardType="decimal-pad" placeholder="e.g. 64" accessibilityLabel="Target weight in kilograms" maxLength={6} />
                </Labeled>
              </View>
              <Text className="text-[13px] text-muted-foreground">Sex is optional. It makes the calorie estimate more exact.</Text>
              <View className="flex-row flex-wrap gap-stack">
                {SEXES.map((s) => (
                  <ChoiceChip key={s.value} label={s.label} selected={sex === s.value} onPress={() => setSex(s.value)} />
                ))}
                <ChoiceChip label="Rather not say" selected={sex === null} onPress={() => setSex(null)} />
              </View>
            </Field>

            <Field label="How active you are">
              <Card className="px-inset">
                {ACTIVITY.map((a, i) => {
                  const on = activity === a.value;
                  return (
                    <View key={a.value}>
                      {i > 0 ? <View className="h-hairline bg-border" /> : null}
                      <Pressable
                        accessibilityRole="radio"
                        aria-checked={on}
                        accessibilityLabel={`${a.label}. ${a.detail}`}
                        onPress={() => setActivity(a.value)}
                        className="min-h-[60px] flex-row items-center gap-item active:opacity-70"
                      >
                        <View className="flex-1">
                          <Text className="text-[17px] text-foreground">{a.label}</Text>
                          <Text className="text-[13px] text-muted-foreground">{a.detail}</Text>
                        </View>
                        <View
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 11,
                            borderWidth: on ? 7 : 2,
                            borderColor: on ? theme.primary : theme.mutedForeground,
                          }}
                        />
                      </Pressable>
                    </View>
                  );
                })}
              </Card>
            </Field>

            <Field label="Your fitness goal">
              <View className="flex-row flex-wrap gap-stack">
                {GOALS.map((g) => (
                  <ChoiceChip key={g.value} label={g.label} selected={goal === g.value} onPress={() => setGoal(g.value)} />
                ))}
              </View>
            </Field>

            <Field label="What you eat">
              <View className="flex-row flex-wrap gap-stack">
                {DIETS.map((d) => (
                  <ChoiceChip key={d.value} label={d.label} selected={diet === d.value} onPress={() => setDiet(d.value)} />
                ))}
              </View>
              <Input
                value={allergies}
                onChangeText={setAllergies}
                placeholder="Allergies or foods you avoid (optional)"
                accessibilityLabel="Allergies or foods you avoid"
                maxLength={300}
                multiline
              />
            </Field>

            <View className="gap-item">
              {error ? <Text className="text-[15px] text-destructive">{error}</Text> : null}
              <Button className="min-h-[52px]" disabled={saving} onPress={() => void save()}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </View>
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

function Labeled({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <View className={className ? `gap-inline ${className}` : "gap-inline"}>
      <Text className="text-[13px] text-muted-foreground">{label}</Text>
      {children}
    </View>
  );
}
