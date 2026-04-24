import Animated, { useSharedValue, withSpring, useAnimatedStyle } from "react-native-reanimated";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RootStackParamList } from "../../App";
import { DirtySlider } from "../components/DirtySlider";
import { Panel } from "../components/Panel";
import { Segmented } from "../components/Segmented";
import { useSettingsStore, bands, colorModes } from "../state/settingsStore";
import { palette, spacing } from "../theme/tokens";
import Slider from "@react-native-community/slider";
import { syncOrchestrator } from "../services/syncOrchestrator";
import { audioNative, type InstalledAppInfo } from "../services/audioNative";
import { SyncHealthStrip, type SyncHealthData } from "../components/SyncHealthStrip";

type Props = NativeStackScreenProps<RootStackParamList, "Dashboard">;

export function DashboardScreen({ navigation }: Props) {
  const controls = useSettingsStore((state) => state.controls);
  const toggles = useSettingsStore((state) => state.toggles);
  const flashbangActive = useSettingsStore((state) => state.flashbangActive);
  const setControl = useSettingsStore((state) => state.setControl);
  const setTargetMusicApp = useSettingsStore((state) => state.setTargetMusicApp);
  const setToggle = useSettingsStore((state) => state.setToggle);
  const triggerFlashbang = useSettingsStore((state) => state.triggerFlashbang);
  const releaseFlashbang = useSettingsStore((state) => state.releaseFlashbang);
  const [appPickerOpen, setAppPickerOpen] = useState(false);
  const [appList, setAppList] = useState<InstalledAppInfo[]>([]);
  const [appListLoading, setAppListLoading] = useState(false);
  const [appListError, setAppListError] = useState("");

  const [syncHealth, setSyncHealth] = useState<SyncHealthData>({
    bleStatus: "disconnected",
    audioCapturing: false,
    lastConfigUpdateAt: 0,
    lastError: "",
  });

  const pulse = useSharedValue(1);
  const flashStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const engineStatus = useMemo(
    () => (toggles.audioEngineEnabled && toggles.bleEngineEnabled ? "SYNC READY" : "PARTIAL"),
    [toggles.audioEngineEnabled, toggles.bleEngineEnabled]
  );

  const handleFlashbang = () => {
    pulse.value = withSpring(1.08, { damping: 8, stiffness: 220 }, () => {
      pulse.value = withSpring(1);
    });
    triggerFlashbang();
    syncOrchestrator.flashbang(450).catch(() => null);
    setTimeout(releaseFlashbang, 450);
  };

  const openAppPicker = useCallback(async () => {
    setAppPickerOpen(true);
    setAppListError("");
    setAppListLoading(true);
    setAppList([]);
    try {
      const apps = await audioNative.getInstalledAudioApps();
      setAppList(apps);
    } catch (e) {
      setAppListError(e instanceof Error ? e.message : "Could not load apps");
    } finally {
      setAppListLoading(false);
    }
  }, []);

  const onSelectTargetApp = useCallback(
    (app: InstalledAppInfo) => {
      if (app.uid < 0) return;
      setTargetMusicApp(app.uid, app.label);
      setAppPickerOpen(false);
    },
    [setTargetMusicApp]
  );

  useEffect(() => {
    const poll = async () => {
      const status = await audioNative.getNativeSyncStatus();
      const bleStatus: SyncHealthData["bleStatus"] = status.connecting
        ? "connecting"
        : status.bleConnected
          ? "connected"
          : "disconnected";
      setSyncHealth({
        bleStatus,
        audioCapturing: status.audioCapturing,
        lastConfigUpdateAt: status.lastConfigUpdateAt,
        lastError: status.lastError,
      });
    };
    poll().catch(() => null);
    const timer = setInterval(() => {
      poll().catch(() => null);
    }, 800);
    return () => clearInterval(timer);
  }, []);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <SyncHealthStrip {...syncHealth} />
      <Panel title="SYSTEM STATUS" subtitle={`Engine: ${engineStatus}`}>
        <Text style={styles.statusText}>BLE Rate: {controls.bleUpdateRateMs}ms</Text>
        <Text style={styles.statusText}>Master Brightness: {(controls.masterBrightness * 100).toFixed(0)}%</Text>
        <Text style={styles.statusText}>
          BLE Link: {controls.bleDeviceAddress && controls.bleServiceUuid && controls.bleCharacteristicUuid ? "READY" : "MISSING CONFIG"}
        </Text>
      </Panel>

      <Panel title="DIRTY 808">
        <DirtySlider value={controls.dirty808Threshold} onChange={(value) => setControl("dirty808Threshold", value)} />
      </Panel>

      <Panel title="FREQUENCY SELECTOR">
        <Segmented values={bands} selected={controls.activeBand} onChange={(value) => setControl("activeBand", value)} />
      </Panel>

      <Panel title="COLOR ENGINE">
        <Segmented
          values={colorModes}
          selected={controls.colorMode}
          onChange={(value) => setControl("colorMode", value)}
        />
        <TextInput
          value={controls.staticColorHex}
          onChangeText={(value) => setControl("staticColorHex", value)}
          placeholder="#A33CFF"
          placeholderTextColor={palette.muted}
          autoCapitalize="characters"
          style={styles.input}
        />
      </Panel>

      <Panel title="BLE UPDATE RATE">
        <Text style={styles.statusText}>{controls.bleUpdateRateMs}ms</Text>
        <Slider
          minimumValue={10}
          maximumValue={200}
          step={1}
          minimumTrackTintColor={palette.neonPurple}
          maximumTrackTintColor={palette.gunmetalEdge}
          thumbTintColor={palette.neonPurple}
          value={controls.bleUpdateRateMs}
          onValueChange={(value) => setControl("bleUpdateRateMs", value)}
        />
      </Panel>

      <Panel title="MASTER BRIGHTNESS">
        <Text style={styles.statusText}>{(controls.masterBrightness * 100).toFixed(0)}%</Text>
        <Slider
          minimumValue={0}
          maximumValue={1}
          step={0.01}
          minimumTrackTintColor={palette.neonPurple}
          maximumTrackTintColor={palette.gunmetalEdge}
          thumbTintColor={palette.neonPurple}
          value={controls.masterBrightness}
          onValueChange={(value) => setControl("masterBrightness", value)}
        />
      </Panel>

      <Panel title="BLE + TARGET CONFIG">
        <TextInput
          value={controls.bleDeviceAddress}
          onChangeText={(value) => setControl("bleDeviceAddress", value.trim())}
          placeholder="BLE Device MAC Address"
          placeholderTextColor={palette.muted}
          autoCapitalize="none"
          style={styles.input}
        />
        <TextInput
          value={controls.bleServiceUuid}
          onChangeText={(value) => setControl("bleServiceUuid", value.trim())}
          placeholder="BLE Service UUID"
          placeholderTextColor={palette.muted}
          autoCapitalize="none"
          style={styles.input}
        />
        <TextInput
          value={controls.bleCharacteristicUuid}
          onChangeText={(value) => setControl("bleCharacteristicUuid", value.trim())}
          placeholder="BLE Characteristic UUID"
          placeholderTextColor={palette.muted}
          autoCapitalize="none"
          style={styles.input}
        />
        <Pressable
          style={({ pressed }) => [styles.targetAppButton, pressed && styles.targetAppButtonPressed]}
          onPress={openAppPicker}
        >
          <Text style={styles.targetAppButtonTitle}>Select Target Music App</Text>
          <Text style={styles.targetAppButtonHint} numberOfLines={1}>
            {controls.targetUid > 0 && controls.targetAppLabel
              ? controls.targetAppLabel
              : "Tap to choose an app — UID is set automatically"}
          </Text>
        </Pressable>
      </Panel>

      <Modal
        visible={appPickerOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setAppPickerOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setAppPickerOpen(false)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Installed apps</Text>
              <Pressable hitSlop={12} onPress={() => setAppPickerOpen(false)} style={styles.modalClose}>
                <Text style={styles.modalCloseText}>✕</Text>
              </Pressable>
            </View>
            <Text style={styles.modalSubtitle}>Choose the app whose audio you want to sync</Text>
            {appListLoading ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="large" color={palette.neonPurple} />
                <Text style={styles.modalLoadingText}>Scanning packages…</Text>
              </View>
            ) : appListError ? (
              <Text style={styles.modalError}>{appListError}</Text>
            ) : (
              <FlatList
                data={appList}
                keyExtractor={(item) => `${item.packageName}-${item.uid}`}
                style={styles.modalList}
                contentContainerStyle={styles.modalListContent}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <Pressable
                    style={({ pressed }) => [styles.appRow, pressed && styles.appRowPressed]}
                    onPress={() => onSelectTargetApp(item)}
                  >
                    <Text style={styles.appRowName} numberOfLines={2}>
                      {item.label}
                    </Text>
                    <Text style={styles.appRowMeta} numberOfLines={1}>
                      {item.packageName}
                    </Text>
                  </Pressable>
                )}
              />
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <Animated.View style={flashStyle}>
        <Pressable
          style={[styles.flashbang, flashbangActive && styles.flashbangActive]}
          onPress={handleFlashbang}
          onLongPress={() => setToggle("stealthKillswitchEnabled", true)}
        >
          <Text style={styles.flashText}>FLASHBANG OVERRIDE</Text>
        </Pressable>
      </Animated.View>

      <Pressable style={styles.navButton} onPress={() => navigation.navigate("Settings")}>
        <Text style={styles.navText}>Open Granular Settings</Text>
      </Pressable>
      <Pressable style={styles.navButton} onPress={() => navigation.navigate("Presets")}>
        <Text style={styles.navText}>Open Vibe Presets</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.obsidian },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  statusText: { color: palette.muted, marginBottom: spacing.xs, fontWeight: "600" },
  flashbang: {
    marginVertical: spacing.md,
    borderRadius: 14,
    paddingVertical: spacing.lg,
    backgroundColor: "#3A1124",
    borderColor: palette.warning,
    borderWidth: 2,
    alignItems: "center",
  },
  flashbangActive: { backgroundColor: palette.white },
  flashText: { color: palette.warning, fontWeight: "900", letterSpacing: 1.1 },
  navButton: {
    backgroundColor: palette.gunmetal,
    borderColor: palette.gunmetalEdge,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  navText: { color: palette.ice, fontWeight: "700", letterSpacing: 0.6 },
  input: {
    backgroundColor: palette.obsidian,
    borderColor: palette.gunmetalEdge,
    borderWidth: 1,
    borderRadius: 10,
    color: palette.ice,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
  },
  targetAppButton: {
    marginTop: spacing.md,
    borderRadius: 14,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: "#0E1018",
    borderWidth: 1.5,
    borderColor: palette.neonPurpleSoft,
    shadowColor: palette.neonPurple,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  targetAppButtonPressed: {
    opacity: 0.92,
    borderColor: palette.neonPurple,
  },
  targetAppButtonTitle: {
    color: palette.ice,
    fontWeight: "800",
    fontSize: 15,
    letterSpacing: 0.4,
  },
  targetAppButtonHint: {
    marginTop: spacing.xs,
    color: palette.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.72)",
    justifyContent: "center",
    padding: spacing.md,
  },
  modalCard: {
    maxHeight: "78%",
    borderRadius: 18,
    backgroundColor: "#0B0C12",
    borderWidth: 1,
    borderColor: palette.gunmetalEdge,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xs,
  },
  modalTitle: {
    color: palette.ice,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.gunmetal,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: palette.gunmetalEdge,
  },
  modalCloseText: {
    color: palette.muted,
    fontSize: 16,
    fontWeight: "700",
  },
  modalSubtitle: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    color: palette.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  modalLoading: {
    paddingVertical: spacing.xl * 2,
    alignItems: "center",
  },
  modalLoadingText: {
    marginTop: spacing.md,
    color: palette.muted,
    fontWeight: "600",
  },
  modalError: {
    color: palette.warning,
    padding: spacing.lg,
    fontWeight: "600",
  },
  modalList: {
    flexGrow: 1,
    minHeight: 120,
  },
  modalListContent: {
    paddingBottom: spacing.lg,
  },
  appRow: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.gunmetalEdge,
  },
  appRowPressed: {
    backgroundColor: "#141824",
  },
  appRowName: {
    color: palette.ice,
    fontSize: 15,
    fontWeight: "700",
  },
  appRowMeta: {
    marginTop: 4,
    color: palette.muted,
    fontSize: 11,
    fontWeight: "600",
  },
});
