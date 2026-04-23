import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Panel } from "../components/Panel";
import { useSettingsStore } from "../state/settingsStore";
import { palette, spacing } from "../theme/tokens";

export function PresetsScreen() {
  const presets = useSettingsStore((state) => state.presets);
  const createPreset = useSettingsStore((state) => state.createPreset);
  const loadPreset = useSettingsStore((state) => state.loadPreset);
  const deletePreset = useSettingsStore((state) => state.deletePreset);
  const [name, setName] = useState("");

  const savePreset = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    createPreset(trimmed);
    setName("");
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Panel title="VIBE PRESETS" subtitle="Save, load, and delete lighting profiles.">
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Preset name"
          placeholderTextColor={palette.muted}
          style={styles.input}
        />
        <Pressable style={styles.saveButton} onPress={savePreset}>
          <Text style={styles.saveText}>SAVE PRESET</Text>
        </Pressable>
      </Panel>

      {presets.map((preset) => (
        <View key={preset.id} style={styles.preset}>
          <Text style={styles.presetName}>{preset.name}</Text>
          <View style={styles.actions}>
            <Pressable style={styles.actionBtn} onPress={() => loadPreset(preset.id)}>
              <Text style={styles.actionText}>LOAD</Text>
            </Pressable>
            <Pressable style={styles.actionBtn} onPress={() => deletePreset(preset.id)}>
              <Text style={styles.actionText}>DELETE</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.obsidian },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  input: {
    backgroundColor: palette.obsidian,
    borderColor: palette.gunmetalEdge,
    borderWidth: 1,
    borderRadius: 12,
    color: palette.ice,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  saveButton: {
    backgroundColor: palette.neonPurpleSoft,
    borderRadius: 12,
    paddingVertical: spacing.sm,
    alignItems: "center",
  },
  saveText: { color: palette.white, fontWeight: "800", letterSpacing: 0.8 },
  preset: {
    backgroundColor: palette.gunmetal,
    borderColor: palette.gunmetalEdge,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  presetName: { color: palette.ice, fontSize: 16, fontWeight: "800", marginBottom: spacing.sm },
  actions: { flexDirection: "row", gap: spacing.sm },
  actionBtn: {
    flex: 1,
    borderColor: palette.neonPurple,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: spacing.xs,
    alignItems: "center",
  },
  actionText: { color: palette.neonPurple, fontWeight: "700" },
});
