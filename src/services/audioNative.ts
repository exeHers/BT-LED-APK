import { NativeEventEmitter, NativeModules } from "react-native";

interface AudioFrame {
  subBass: number;
  punch: number;
  treble: number;
  timestamp: number;
}

type CaptureConfig = {
  sampleRate: number;
  fftSize: number;
  targetUid?: number;
};

type NativeSyncConfig = {
  sampleRate?: number;
  fftSize?: number;
  targetUid?: number;
  updateRateMs?: number;
  dirtyThreshold?: number;
  glitchMode?: boolean;
  killswitch?: boolean;
  colorMode?: "single" | "mixed";
  activeBand?: "bass" | "mids" | "treble";
  staticColorHex?: string;
  masterBrightness?: number;
  flashbangArmed?: boolean;
  bleDeviceAddress?: string;
  bleServiceUuid?: string;
  bleCharacteristicUuid?: string;
};

export type InstalledAppInfo = {
  label: string;
  packageName: string;
  uid: number;
};

interface AudioSyncNativeModule {
  getInstalledAudioApps(): Promise<InstalledAppInfo[]>;
  requestCapturePermission(): Promise<void>;
  startCapture(config: CaptureConfig): Promise<void>;
  stopCapture(): Promise<void>;
  startForegroundDaemon(): Promise<void>;
  stopForegroundDaemon(): Promise<void>;
  startNativeSync(config: NativeSyncConfig): Promise<void>;
  stopNativeSync(): Promise<void>;
  updateNativeSync(config: NativeSyncConfig): Promise<void>;
  triggerFlashbang(durationMs: number): Promise<void>;
  getDiagnostics(): Promise<{
    hasProjectionPermission: boolean;
    isCaptureRunning: boolean;
    targetUid: number;
    sdk: number;
  }>;
  getNativeSyncStatus(): Promise<{
    serviceRunning: boolean;
    bleConnected: boolean;
    connecting: boolean;
    audioCapturing: boolean;
    lastAudioFrameAt: number;
    lastConfigUpdateAt: number;
    lastError: string;
  }>;
}

const { AudioSyncModule } = NativeModules as { AudioSyncModule: AudioSyncNativeModule };
const emitter = AudioSyncModule ? new NativeEventEmitter(AudioSyncModule as never) : null;

export const audioNative = {
  async getInstalledAudioApps(): Promise<InstalledAppInfo[]> {
    if (!AudioSyncModule?.getInstalledAudioApps) return [];
    const raw = await AudioSyncModule.getInstalledAudioApps();
    if (!Array.isArray(raw)) return [];
    return raw.map((row: { label?: string; packageName?: string; uid?: number }) => ({
      label: String(row.label ?? ""),
      packageName: String(row.packageName ?? ""),
      uid: Number(row.uid ?? -1),
    }));
  },
  async requestPermission() {
    if (!AudioSyncModule) throw new Error("AudioSyncModule native binding missing.");
    return AudioSyncModule.requestCapturePermission();
  },
  async startCapture(config: CaptureConfig) {
    if (!AudioSyncModule) throw new Error("AudioSyncModule native binding missing.");
    return AudioSyncModule.startCapture(config);
  },
  async stopCapture() {
    if (!AudioSyncModule) return;
    await AudioSyncModule.stopCapture();
  },
  async startDaemon() {
    if (!AudioSyncModule) return;
    await AudioSyncModule.startForegroundDaemon();
  },
  async stopDaemon() {
    if (!AudioSyncModule) return;
    await AudioSyncModule.stopForegroundDaemon();
  },
  async diagnostics() {
    if (!AudioSyncModule) {
      return { hasProjectionPermission: false, isCaptureRunning: false, targetUid: -1, sdk: 0 };
    }
    return AudioSyncModule.getDiagnostics();
  },
  onFrame(callback: (frame: AudioFrame) => void) {
    if (!emitter) return { remove: () => undefined };
    return emitter.addListener("AudioSyncFftFrame", callback);
  },
  async startNativeSync(config: NativeSyncConfig) {
    if (!AudioSyncModule) throw new Error("AudioSyncModule native binding missing.");
    await AudioSyncModule.startNativeSync(config);
  },
  async stopNativeSync() {
    if (!AudioSyncModule) return;
    await AudioSyncModule.stopNativeSync();
  },
  async updateNativeSync(config: NativeSyncConfig) {
    if (!AudioSyncModule) return;
    await AudioSyncModule.updateNativeSync(config);
  },
  async triggerFlashbang(durationMs: number) {
    if (!AudioSyncModule) return;
    await AudioSyncModule.triggerFlashbang(durationMs);
  },
  async getNativeSyncStatus() {
    if (!AudioSyncModule) {
      return {
        serviceRunning: false,
        bleConnected: false,
        connecting: false,
        audioCapturing: false,
        lastAudioFrameAt: 0,
        lastConfigUpdateAt: 0,
        lastError: "",
      };
    }
    return AudioSyncModule.getNativeSyncStatus();
  },
};

export type { AudioFrame, CaptureConfig, NativeSyncConfig };
