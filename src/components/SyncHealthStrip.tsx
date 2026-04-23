import { StyleSheet, Text, View } from "react-native";
import { palette, spacing } from "../theme/tokens";

export interface SyncHealthData {
  bleStatus: "connected" | "connecting" | "disconnected";
  audioCapturing: boolean;
  lastConfigUpdateAt: number;
  lastError: string;
}

const statusColor = (status: SyncHealthData["bleStatus"]) => {
  if (status === "connected") return "#1FE3A8";
  if (status === "connecting") return "#FFD447";
  return "#FF4D73";
};

const statusLabel = (status: SyncHealthData["bleStatus"]) => {
  if (status === "connected") return "CONNECTED";
  if (status === "connecting") return "CONNECTING";
  return "DISCONNECTED";
};

const formatTimestamp = (timestamp: number) => {
  if (!timestamp) return "--:--:--.---";
  const date = new Date(timestamp);
  return `${date.toLocaleTimeString("en-US", { hour12: false })}.${String(date.getMilliseconds()).padStart(3, "0")}`;
};

export function SyncHealthStrip({ bleStatus, audioCapturing, lastConfigUpdateAt, lastError }: SyncHealthData) {
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: statusColor(bleStatus) }]} />
        <Text style={styles.readout}>BLE {statusLabel(bleStatus)}</Text>
        <Text style={styles.readout}>AUDIO {audioCapturing ? "LIVE" : "IDLE"}</Text>
        <Text style={styles.timestamp}>CFG {formatTimestamp(lastConfigUpdateAt)}</Text>
      </View>
      {lastError ? <Text style={styles.errorText}>{lastError}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: palette.gunmetal,
    borderColor: palette.gunmetalEdge,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    shadowOpacity: 0.8,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  readout: {
    color: palette.ice,
    fontSize: 11,
    letterSpacing: 0.8,
    fontWeight: "800",
  },
  timestamp: {
    marginLeft: "auto",
    color: palette.muted,
    fontSize: 11,
    fontFamily: "monospace",
    letterSpacing: 0.4,
  },
  errorText: {
    color: palette.warning,
    marginTop: spacing.xs,
    fontSize: 10,
    letterSpacing: 0.5,
    fontWeight: "700",
  },
});
