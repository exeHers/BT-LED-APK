import { Pressable, StyleSheet, Text, View } from "react-native";
import { palette, spacing } from "../theme/tokens";

interface SegmentedProps<T extends string> {
  values: T[];
  selected: T;
  onChange: (value: T) => void;
}

export function Segmented<T extends string>({ values, selected, onChange }: SegmentedProps<T>) {
  return (
    <View style={styles.row}>
      {values.map((value) => {
        const active = value === selected;
        return (
          <Pressable
            key={value}
            onPress={() => onChange(value)}
            style={[styles.button, active && styles.activeButton]}
          >
            <Text style={[styles.text, active && styles.activeText]}>{value.toUpperCase()}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm },
  button: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.gunmetalEdge,
    backgroundColor: palette.obsidian,
    paddingVertical: spacing.sm,
    alignItems: "center",
  },
  activeButton: {
    borderColor: palette.neonPurple,
    backgroundColor: "#251236",
  },
  text: {
    color: palette.muted,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  activeText: {
    color: palette.ice,
  },
});
