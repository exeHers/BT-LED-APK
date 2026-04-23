import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { palette, spacing } from "../theme/tokens";

interface PanelProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function Panel({ title, subtitle, children }: PanelProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.gunmetal,
    borderColor: palette.gunmetalEdge,
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  title: {
    color: palette.ice,
    fontSize: 16,
    letterSpacing: 0.8,
    fontWeight: "800",
  },
  subtitle: {
    color: palette.muted,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  body: {
    marginTop: spacing.sm,
  },
});
