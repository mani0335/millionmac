import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ChoiceChip } from "@/components/ChoiceChip";
import { DateField, SegmentedControl } from "@/components/native";
import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteAccount, getProfile, updateProfile, type GetProfileOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { FOCUS_AREAS, TIMES_OF_DAY } from "@/lib/lifeos";
import { signOut, useSession } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

type TimeOfDay = (typeof TIMES_OF_DAY)[number]["value"];

const two = (n: number) => String(n).padStart(2, "0");
const toDate = (time: string | null, fallback: string) => {
  const [h, m] = (time ?? fallback).split(":").map(Number);
  const d = new Date();
  d.setHours(h ?? 0, m ?? 0, 0, 0);
  return d;
};
const toTime = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const toast = useToast();
  const { session } = useSession();
  const [profile, setProfile] = useState<GetProfileOutput | null>(null);
  const [name, setName] = useState("");
  const [failed, setFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  const load = useCallback(async () => {
    try {
      let p = await getProfile();
      // The phone knows its timezone, so it is never asked for.
      if (p.timezone !== timezone) p = await updateProfile({ timezone });
      setProfile(p);
      setName(p.fullName ?? "");
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [timezone]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const save = async (patch: Parameters<typeof updateProfile>[0], message: string) => {
    const before = profile;
    if (before) setProfile({ ...before, ...patch } as GetProfileOutput);
    try {
      setProfile(await updateProfile(patch));
      toast.show({ message });
    } catch {
      setProfile(before);
      toast.show({ message: "Couldn't save. Try again." });
    }
  };

  const removeAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      await signOut();
    } catch {
      setDeleting(false);
      toast.show({ message: "Couldn't delete your account. Try again." });
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
          paddingBottom: clearance + space.group,
          gap: space.group,
        }}
      >
        <View>
          <Text accessibilityRole="header" className="text-[28px] font-bold text-foreground">
            You
          </Text>
          {session?.user.email ? <Text className="text-[15px] text-muted-foreground">{session.user.email}</Text> : null}
        </View>

        {profile === null ? (
          failed ? (
            <LoadFailed what="your profile" onRetry={() => void load()} />
          ) : (
            <RowsSkeleton rows={3} />
          )
        ) : (
          <>
            <View className="gap-item">
              <Text accessibilityRole="header" className="text-[15px] font-semibold text-muted-foreground">
                Name
              </Text>
              <Input
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                accessibilityLabel="Your name"
                textContentType="name"
                autoComplete="name"
                returnKeyType="done"
                maxLength={80}
                onBlur={() => {
                  const next = name.trim() || null;
                  if (next !== profile.fullName) void save({ fullName: next }, "Name saved");
                }}
              />
            </View>

            <View className="gap-item">
              <Text accessibilityRole="header" className="text-[15px] font-semibold text-muted-foreground">
                Your day
              </Text>
              <Card className="px-inset py-stack">
                <DateField
                  label="Wake up"
                  mode="time"
                  value={toDate(profile.wakeTime, "07:00")}
                  onChange={(d) => void save({ wakeTime: toTime(d) }, "Wake-up time saved")}
                />
                <View className="h-hairline bg-border" />
                <DateField
                  label="Bedtime"
                  mode="time"
                  value={toDate(profile.sleepTime, "23:00")}
                  onChange={(d) => void save({ sleepTime: toTime(d) }, "Bedtime saved")}
                />
                <View className="h-hairline bg-border" />
                <View className="min-h-[44px] flex-row items-center justify-between">
                  <Text>Timezone</Text>
                  <Text className="text-muted-foreground">{profile.timezone.replace(/_/g, " ")}</Text>
                </View>
              </Card>
            </View>

            <View className="gap-item">
              <Text accessibilityRole="header" className="text-[15px] font-semibold text-muted-foreground">
                When you're at your best
              </Text>
              <SegmentedControl<TimeOfDay>
                value={profile.peakTime && profile.peakTime !== "__unknown__" ? profile.peakTime : "morning"}
                onChange={(peakTime) => void save({ peakTime }, "Saved")}
                options={TIMES_OF_DAY.map((t) => ({ label: t.label, value: t.value }))}
              />
            </View>

            <View className="gap-item">
              <Text accessibilityRole="header" className="text-[15px] font-semibold text-muted-foreground">
                What you want more of
              </Text>
              <View className="flex-row flex-wrap gap-stack">
                {FOCUS_AREAS.map((f) => {
                  const on = profile.focusAreas.includes(f.value);
                  return (
                    <ChoiceChip
                      key={f.value}
                      role="checkbox"
                      label={f.label}
                      selected={on}
                      onPress={() =>
                        void save(
                          { focusAreas: on ? profile.focusAreas.filter((x) => x !== f.value) : [...profile.focusAreas, f.value] },
                          "Saved",
                        )
                      }
                    />
                  );
                })}
              </View>
            </View>
          </>
        )}

        <View className="gap-item">
          <Text accessibilityRole="header" className="text-[15px] font-semibold text-muted-foreground">
            Lifestyle and body
          </Text>
          <Text className="text-[15px] text-muted-foreground">
            Your lifestyle, height, weight, goal and diet. Nutrition targets are estimated from these.
          </Text>
          <Button variant="tinted" onPress={() => router.push("/body")}>
            Edit lifestyle and body
          </Button>
        </View>

        <View className="gap-stack">
          <Button variant="tinted" onPress={() => void signOut()}>
            Sign out
          </Button>
          <Button variant="ghost" onPress={() => router.push("/privacy")}>
            Privacy
          </Button>
        </View>

        <View>
          {confirmDelete ? (
            <View className="gap-stack">
              <Text className="text-[15px] text-muted-foreground">
                This removes your account, habits and history for good.
              </Text>
              <Pressable
                accessibilityRole="button"
                disabled={deleting}
                onPress={() => void removeAccount()}
                className="min-h-[44px] items-center justify-center rounded-control bg-destructive px-4 active:opacity-80"
              >
                <Text className="font-semibold text-destructive-foreground">{deleting ? "Deleting…" : "Delete my account forever"}</Text>
              </Pressable>
              <Button variant="ghost" onPress={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => setConfirmDelete(true)}
              className="min-h-[44px] items-center justify-center active:opacity-70"
            >
              <Text className="text-destructive">Delete account…</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
