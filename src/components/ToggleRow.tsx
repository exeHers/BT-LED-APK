import { Switch, StyleSheet, Text, View } from "react-native";
import { palette, spacing } from "../theme/tokens";

interface ToggleRowProps {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function ToggleRow({ label, value, onChange }: ToggleRowProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: palette.gunmetalEdge, true: palette.neonPurpleSoft }}
        thumbColor={value ? palette.neonPurple : palette.ice}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  label: {
    color: palette.ice,
    fontSize: 14,
    fontWeight: "600",
  },
});
