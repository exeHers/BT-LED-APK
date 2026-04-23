import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  ColorMode,
  ControlSettings,
  FrequencyBand,
  ToggleSettings,
  VibePreset,
} from "../types/settings";
import { mmkvStorage } from "./mmkvStorage";

interface SettingsState {
  toggles: ToggleSettings;
  controls: ControlSettings;
  presets: VibePreset[];
  flashbangActive: boolean;
  setToggle: <K extends keyof ToggleSettings>(key: K, value: ToggleSettings[K]) => void;
  setControl: <K extends keyof ControlSettings>(key: K, value: ControlSettings[K]) => void;
  triggerFlashbang: () => void;
  releaseFlashbang: () => void;
  createPreset: (name: string) => void;
  loadPreset: (presetId: string) => void;
  deletePreset: (presetId: string) => void;
}

const baseToggles: ToggleSettings = {
  audioEngineEnabled: true,
  bleEngineEnabled: true,
  backgroundDaemonEnabled: true,
  websocketEnabled: false,
  glitchModeEnabled: true,
  stealthKillswitchEnabled: false,
  flashbangArmed: false,
};

const baseControls: ControlSettings = {
  dirty808Threshold: 0.65,
  activeBand: "bass",
  colorMode: "mixed",
  staticColorHex: "#A33CFF",
  bleUpdateRateMs: 35,
  masterBrightness: 1,
  targetUid: -1,
  bleDeviceAddress: "",
  bleServiceUuid: "",
  bleCharacteristicUuid: "",
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      toggles: baseToggles,
      controls: baseControls,
      presets: [],
      flashbangActive: false,
      setToggle: (key, value) =>
        set((state) => ({
          toggles: {
            ...state.toggles,
            [key]: value,
          },
        })),
      setControl: (key, value) =>
        set((state) => ({
          controls: {
            ...state.controls,
            [key]: value,
          },
        })),
      triggerFlashbang: () => set({ flashbangActive: true, toggles: { ...get().toggles, flashbangArmed: true } }),
      releaseFlashbang: () => set({ flashbangActive: false, toggles: { ...get().toggles, flashbangArmed: false } }),
      createPreset: (name) => {
        const now = Date.now();
        const preset: VibePreset = {
          id: `${now}`,
          name,
          toggles: get().toggles,
          controls: get().controls,
          createdAt: now,
        };
        set((state) => ({ presets: [preset, ...state.presets] }));
      },
      loadPreset: (presetId) => {
        const preset = get().presets.find((item) => item.id === presetId);
        if (!preset) return;
        set({ toggles: preset.toggles, controls: preset.controls });
      },
      deletePreset: (presetId) => set((state) => ({ presets: state.presets.filter((item) => item.id !== presetId) })),
    }),
    {
      name: "settings-store",
      version: 1,
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({
        toggles: state.toggles,
        controls: state.controls,
        presets: state.presets,
      }),
    }
  )
);

export const bands: FrequencyBand[] = ["bass", "mids", "treble"];
export const colorModes: ColorMode[] = ["single", "mixed"];
