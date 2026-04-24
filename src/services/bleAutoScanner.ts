import { BleManager, Device, Service } from "react-native-ble-plx";

const bleManager = new BleManager();

export type ScannedBleDevice = {
  id: string;
  name: string;
  rssi: number | null;
};

function deviceDisplayName(device: Device): string {
  return device.name?.trim() || device.localName?.trim() || "Unknown device";
}

export async function scanBleDevices(
  onDevice: (d: ScannedBleDevice) => void,
  onScanError: (message: string) => void,
  signal: AbortSignal
): Promise<void> {
  const seen = new Set<string>();
  await bleManager.startDeviceScan(null, null, (error, device) => {
    if (signal.aborted) return;
    if (error) {
      onScanError(error.message);
      return;
    }
    if (!device) return;
    if (seen.has(device.id)) return;
    seen.add(device.id);
    onDevice({
      id: device.id,
      name: deviceDisplayName(device),
      rssi: device.rssi,
    });
  });
}

export async function stopBleScan(): Promise<void> {
  await bleManager.stopDeviceScan().catch(() => null);
}

async function findFirstWritableCharacteristic(device: Device): Promise<{ serviceUuid: string; characteristicUuid: string }> {
  const services: Service[] = await device.services();
  for (const service of services) {
    const characteristics = await service.characteristics();
    for (const ch of characteristics) {
      if (ch.isWritableWithResponse || ch.isWritableWithoutResponse) {
        return {
          serviceUuid: service.uuid,
          characteristicUuid: ch.uuid,
        };
      }
    }
  }
  throw new Error("No writable GATT characteristic found on this device.");
}

export async function resolveBleGattForDevice(deviceId: string): Promise<{
  deviceId: string;
  serviceUuid: string;
  characteristicUuid: string;
}> {
  const device = await bleManager.connectToDevice(deviceId, { autoConnect: false });
  try {
    await device.discoverAllServicesAndCharacteristics();
    const { serviceUuid, characteristicUuid } = await findFirstWritableCharacteristic(device);
    return { deviceId: device.id, serviceUuid, characteristicUuid };
  } finally {
    await bleManager.cancelDeviceConnection(device.id).catch(() => null);
  }
}
