import { audioNative } from "./audioNative";
import type { ControlSettings, ToggleSettings } from "../types/settings";

export class SyncOrchestrator {
  private running = false;

  async start(controls: ControlSettings, toggles: ToggleSettings) {
    await audioNative.requestPermission();
    await audioNative.startNativeSync({
      sampleRate: 44100,
      fftSize: 1024,
      updateRateMs: controls.bleUpdateRateMs,
      dirtyThreshold: controls.dirty808Threshold,
      glitchMode: toggles.glitchModeEnabled,
      killswitch: toggles.stealthKillswitchEnabled,
      colorMode: controls.colorMode,
      activeBand: controls.activeBand,
      staticColorHex: controls.staticColorHex,
      masterBrightness: controls.masterBrightness,
      flashbangArmed: toggles.flashbangArmed,
      bleDeviceAddress: controls.bleDeviceAddress,
      bleServiceUuid: controls.bleServiceUuid,
      bleCharacteristicUuid: controls.bleCharacteristicUuid,
      ...(controls.targetUid > 0 ? { targetUid: controls.targetUid } : {}),
    });
    this.running = true;
  }

  async update(controls: ControlSettings, toggles: ToggleSettings) {
    if (!this.running) return;
    await audioNative.updateNativeSync({
      updateRateMs: controls.bleUpdateRateMs,
      dirtyThreshold: controls.dirty808Threshold,
      glitchMode: toggles.glitchModeEnabled,
      killswitch: toggles.stealthKillswitchEnabled,
      colorMode: controls.colorMode,
      activeBand: controls.activeBand,
      staticColorHex: controls.staticColorHex,
      masterBrightness: controls.masterBrightness,
      flashbangArmed: toggles.flashbangArmed,
      bleDeviceAddress: controls.bleDeviceAddress,
      bleServiceUuid: controls.bleServiceUuid,
      bleCharacteristicUuid: controls.bleCharacteristicUuid,
      ...(controls.targetUid > 0 ? { targetUid: controls.targetUid } : {}),
    });
  }

  async flashbang(durationMs = 450) {
    if (!this.running) return;
    await audioNative.triggerFlashbang(durationMs);
  }

  async stop() {
    await audioNative.stopNativeSync();
    this.running = false;
  }
}

export const syncOrchestrator = new SyncOrchestrator();
