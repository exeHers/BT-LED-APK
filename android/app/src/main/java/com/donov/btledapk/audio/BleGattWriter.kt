package com.donov.btledapk.audio

import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattService
import android.bluetooth.BluetoothProfile
import android.content.Context
import android.os.Build
import java.util.UUID
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference

/**
 * Minimal GATT client for LED payload writes. Runs callbacks on main thread; queue drains on worker.
 */
class BleGattWriter(private val context: Context) {
  private val adapter: BluetoothAdapter? = BluetoothAdapter.getDefaultAdapter()
  private val gattRef = AtomicReference<BluetoothGatt?>(null)
  private val writeCharRef = AtomicReference<BluetoothGattCharacteristic?>(null)
  private val serviceUuidRef = AtomicReference<String?>(null)
  private val charUuidRef = AtomicReference<String?>(null)
  private val addressRef = AtomicReference<String?>(null)

  private val queue = LinkedBlockingQueue<ByteArray>(64)
  private val workerRunning = AtomicBoolean(false)
  private var worker: Thread? = null

  private val callback = object : BluetoothGattCallback() {
    override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
      if (newState == BluetoothProfile.STATE_CONNECTED) {
        AudioSyncRuntime.bleConnecting = true
        gatt.discoverServices()
      } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
        AudioSyncRuntime.bleConnected = false
        AudioSyncRuntime.bleConnecting = false
        writeCharRef.set(null)
      }
    }

    override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) {
      AudioSyncRuntime.bleConnecting = false
      if (status == BluetoothGatt.GATT_SUCCESS) {
        bindCharacteristicFromConfig()
        AudioSyncRuntime.bleConnected = writeCharRef.get() != null
      } else {
        AudioSyncRuntime.setError("GATT service discovery failed: $status")
      }
    }

    override fun onCharacteristicWrite(gatt: BluetoothGatt, characteristic: BluetoothGattCharacteristic, status: Int) {
      // next write from queue handled by polling
    }
  }

  fun updateTarget(address: String, serviceUuid: String, charUuid: String) {
    val prev = addressRef.get()
    addressRef.set(address)
    serviceUuidRef.set(serviceUuid)
    charUuidRef.set(charUuid)
    if (prev != null && prev != address) {
      disconnect()
    }
    bindCharacteristicFromConfig()
  }

  fun connectIfNeeded() {
    val address = addressRef.get() ?: return
    val su = serviceUuidRef.get() ?: return
    val cu = charUuidRef.get() ?: return
    if (address.isBlank() || su.isBlank() || cu.isBlank()) return
    if (gattRef.get() != null && AudioSyncRuntime.bleConnected) {
      bindCharacteristicFromConfig()
      return
    }
    val ad = adapter ?: return
    if (!ad.isEnabled) {
      AudioSyncRuntime.setError("Bluetooth adapter disabled")
      return
    }
    AudioSyncRuntime.bleConnecting = true
    AudioSyncRuntime.bleConnected = false
    val device: BluetoothDevice = try {
      ad.getRemoteDevice(address)
    } catch (e: IllegalArgumentException) {
      AudioSyncRuntime.bleConnecting = false
      AudioSyncRuntime.setError("Invalid BLE address: ${e.message}")
      return
    }
    disconnect()
    val gatt = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      device.connectGatt(context, false, callback, BluetoothDevice.TRANSPORT_LE)
    } else {
      device.connectGatt(context, false, callback)
    }
    gattRef.set(gatt)
  }

  private fun bindCharacteristicFromConfig() {
    val gatt = gattRef.get() ?: return
    val su = serviceUuidRef.get() ?: return
    val cu = charUuidRef.get() ?: return
    try {
      val svcUuid = UUID.fromString(normalizeUuid(su))
      val chUuid = UUID.fromString(normalizeUuid(cu))
      val svc: BluetoothGattService? = gatt.getService(svcUuid)
      val ch = svc?.getCharacteristic(chUuid)
      writeCharRef.set(ch)
      if (ch == null) {
        AudioSyncRuntime.setError("GATT characteristic not found")
      }
    } catch (e: Exception) {
      AudioSyncRuntime.setError("BLE UUID parse error: ${e.message}")
    }
  }

  fun disconnect() {
    try {
      gattRef.get()?.disconnect()
      gattRef.get()?.close()
    } catch (_: Exception) {
    }
    gattRef.set(null)
    writeCharRef.set(null)
    AudioSyncRuntime.bleConnected = false
    AudioSyncRuntime.bleConnecting = false
    queue.clear()
  }

  fun startWritePump() {
    if (workerRunning.getAndSet(true)) return
    worker = Thread({
      while (workerRunning.get()) {
        try {
          val payload = queue.poll(200, TimeUnit.MILLISECONDS) ?: continue
          val gatt = gattRef.get()
          val ch = writeCharRef.get()
          if (gatt == null || ch == null) continue
          val props = ch.properties
          val writeType = when {
            props and BluetoothGattCharacteristic.PROPERTY_WRITE > 0 ->
              BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
            props and BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE > 0 ->
              BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE
            else -> BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
          }
          ch.value = payload
          try {
            gatt.writeCharacteristic(ch)
          } catch (_: Exception) {
          }
        } catch (_: InterruptedException) {
          break
        }
      }
    }, "ble-write-pump").also { it.start() }
  }

  fun stopWritePump() {
    workerRunning.set(false)
    worker?.interrupt()
    worker = null
  }

  fun enqueuePayload(bytes: ByteArray) {
    if (!queue.offer(bytes)) {
      queue.poll()
      queue.offer(bytes)
    }
  }

  private fun normalizeUuid(s: String): String {
    val t = s.trim()
    if (t.length == 4) {
      return "0000${t.lowercase()}-0000-1000-8000-00805f9b34fb"
    }
    return t
  }
}
