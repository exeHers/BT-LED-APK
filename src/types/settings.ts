export type FrequencyBand = "bass" | "mids" | "treble";
export type ColorMode = "single" | "mixed";

export interface ToggleSettings {
  audioEngineEnabled: boolean;
  bleEngineEnabled: boolean;
  backgroundDaemonEnabled: boolean;
  websocketEnabled: boolean;
  glitchModeEnabled: boolean;
  stealthKillswitchEnabled: boolean;
  flashbangArmed: boolean;
}

export interface ControlSettings {
  dirty808Threshold: number;
  activeBand: FrequencyBand;
  colorMode: ColorMode;
  staticColorHex: string;
  bleUpdateRateMs: number;
  masterBrightness: number;
  targetUid: number;
  bleDeviceAddress: string;
  bleServiceUuid: string;
  bleCharacteristicUuid: string;
}

export interface VibePreset {
  id: string;
  name: string;
  toggles: ToggleSettings;
  controls: ControlSettings;
  createdAt: number;
}
