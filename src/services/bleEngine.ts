import { BleManager, Device } from "react-native-ble-plx";
import { Buffer } from "buffer";

export class BleEngine {
  private readonly manager = new BleManager();
  private device: Device | null = null;
  private serviceUuid = "";
  private characteristicUuid = "";

  async connect(deviceId: string, serviceUuid: string, characteristicUuid: string) {
    const device = await this.manager.connectToDevice(deviceId, { autoConnect: false });
    await device.discoverAllServicesAndCharacteristics();
    this.device = device;
    this.serviceUuid = serviceUuid;
    this.characteristicUuid = characteristicUuid;
  }

  async disconnect() {
    if (!this.device) return;
    await this.manager.cancelDeviceConnection(this.device.id);
    this.device = null;
  }

  async sendHexPayload(bytes: number[]) {
    if (!this.device) throw new Error("No BLE device connected.");
    const framed = [0x7e, ...bytes, 0xef];
    const base64Value = Buffer.from(framed).toString("base64");
    await this.device.writeCharacteristicWithResponseForService(
      this.serviceUuid,
      this.characteristicUuid,
      base64Value
    );
  }
}
