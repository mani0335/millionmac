import { Pressable } from "react-native";

import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";

interface ChoiceChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** checkbox when several can be chosen, radio when one. */
  role?: "checkbox" | "radio";
  className?: string;
}

export function ChoiceChip({ label, selected, onPress, role = "radio", className }: ChoiceChipProps) {
  return (
    <Pressable
      accessibilityRole={role}
      aria-checked={selected}
      accessibilityLabel={label}
      onPress={onPress}
      className={cn(
        "min-h-[44px] items-center justify-center rounded-full px-4 active:opacity-80",
        selected ? "bg-primary" : "bg-muted",
        className,
      )}
    >
      <Text className={selected ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] text-foreground"}>{label}</Text>
    </Pressable>
  );
}
