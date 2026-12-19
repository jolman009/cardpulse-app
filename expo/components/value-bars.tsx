import { View } from "react-native";

import { money } from "@/lib/money";

const HEIGHT = 56;
const SLOTS = 12;
const RECENT = 3;

/** The collection total after each of the latest value updates; the newest three bars are highlighted. */
export function ValueBars({ series }: { series: number[] }) {
  const bars = series.slice(-SLOTS);
  const max = Math.max(1, ...bars);
  const first = bars[0];
  const last = bars[bars.length - 1];
  const label =
    first == null || last == null
      ? "No value history yet"
      : `Collection value over the last ${bars.length} value updates, from ${money(first)} to ${money(last)}`;
  return (
    <View className="flex-row items-end gap-[6px]" style={{ height: HEIGHT }} accessible accessibilityRole="image" accessibilityLabel={label}>
      {bars.length === 0
        ? Array.from({ length: SLOTS }, (_, slot) => <View key={slot} className="flex-1 rounded-[3px] bg-secondary" style={{ height: 6 }} />)
        : bars.map((value, index) => (
            <View
              key={index}
              className={index >= bars.length - RECENT ? "flex-1 rounded-[3px] bg-primary/60" : "flex-1 rounded-[3px] bg-secondary"}
              style={{ height: Math.max(4, Math.round((value / max) * HEIGHT)) }}
            />
          ))}
    </View>
  );
}
