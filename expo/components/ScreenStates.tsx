import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

/** Placeholder rows in the shape of a habit list while it loads. */
export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <View className="gap-item" accessibilityLabel="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className="flex-row items-center gap-item">
          <View className="h-[30px] w-[30px] rounded-full bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[14px] w-2/3 rounded-full bg-muted" />
            <View className="h-[10px] w-1/3 rounded-full bg-muted" />
          </View>
        </View>
      ))}
    </View>
  );
}

export function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <View className="items-start gap-item py-group">
      <Text className="text-[17px] text-foreground">{`Couldn't load ${what}. Check your connection and try again.`}</Text>
      <Button variant="tinted" onPress={onRetry}>
        Retry
      </Button>
    </View>
  );
}
