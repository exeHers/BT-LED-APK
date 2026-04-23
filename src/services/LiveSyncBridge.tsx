import { useEffect, useRef } from "react";
import { useSettingsStore } from "../state/settingsStore";
import { syncOrchestrator } from "./syncOrchestrator";
import type { ControlSettings, ToggleSettings } from "../types/settings";

const hasBleConfig = (controls: ControlSettings) =>
  controls.bleDeviceAddress.trim().length > 0 &&
  controls.bleServiceUuid.trim().length > 0 &&
  controls.bleCharacteristicUuid.trim().length > 0;

const shouldRun = (toggles: ToggleSettings, controls: ControlSettings) =>
  toggles.audioEngineEnabled &&
  toggles.bleEngineEnabled &&
  toggles.backgroundDaemonEnabled &&
  hasBleConfig(controls);

export function LiveSyncBridge() {
  const controls = useSettingsStore((state) => state.controls);
  const toggles = useSettingsStore((state) => state.toggles);
  const runningRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const runState = shouldRun(toggles, controls);
      if (runState && !runningRef.current) {
        await syncOrchestrator.start(controls, toggles);
        if (!cancelled) {
          runningRef.current = true;
        }
        return;
      }
      if (!runState && runningRef.current) {
        await syncOrchestrator.stop();
        if (!cancelled) {
          runningRef.current = false;
        }
        return;
      }
      if (runState && runningRef.current) {
        await syncOrchestrator.update(controls, toggles);
      }
    };

    run().catch(() => null);
    return () => {
      cancelled = true;
    };
  }, [controls, toggles]);

  useEffect(() => {
    return () => {
      syncOrchestrator.stop().catch(() => null);
    };
  }, []);

  return null;
}
