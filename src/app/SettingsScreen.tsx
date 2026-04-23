import { ScrollView, StyleSheet } from "react-native";
import { Panel } from "../components/Panel";
import { ToggleRow } from "../components/ToggleRow";
import { useSettingsStore } from "../state/settingsStore";
import { palette, spacing } from "../theme/tokens";

const toggleLabels = {
  audioEngineEnabled: "Audio Engine",
  bleEngineEnabled: "BLE Engine",
  backgroundDaemonEnabled: "Background Daemon",
  websocketEnabled: "WebSocket Listener",
  glitchModeEnabled: "Broken Neon Glitch",
  stealthKillswitchEnabled: "Stealth Killswitch",
  flashbangArmed: "Flashbang Armed",
} as const;

export function SettingsScreen() {
  const toggles = useSettingsStore((state) => state.toggles);
  const setToggle = useSettingsStore((state) => state.setToggle);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Panel title="MASTER CONTROL" subtitle="Independent toggles for every runtime domain.">
        {(Object.keys(toggleLabels) as (keyof typeof toggleLabels)[]).map((key) => (
          <ToggleRow key={key} label={toggleLabels[key]} value={toggles[key]} onChange={(value) => setToggle(key, value)} />
        ))}
      </Panel>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.obsidian },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
});
