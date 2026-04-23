import Slider from "@react-native-community/slider";
import { StyleSheet, Text, View } from "react-native";
import { palette, spacing } from "../theme/tokens";

interface DirtySliderProps {
  value: number;
  onChange: (value: number) => void;
}

export function DirtySlider({ value, onChange }: DirtySliderProps) {
  return (
    <View>
      <Text style={styles.label}>Dirty 808 Threshold: {(value * 100).toFixed(0)}%</Text>
      <Slider
        style={styles.slider}
        minimumValue={0}
        maximumValue={1}
        step={0.01}
        minimumTrackTintColor={palette.neonPurple}
        maximumTrackTintColor={palette.gunmetalEdge}
        thumbTintColor={palette.neonPurple}
        value={value}
        onValueChange={onChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    color: palette.ice,
    marginBottom: spacing.xs,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  slider: {
    width: "100%",
    height: 28,
  },
});
