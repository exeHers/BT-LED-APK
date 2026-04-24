package com.donov.btledapk.audio

import com.facebook.react.bridge.ReadableMap

data class NativeSyncConfig(
  val sampleRate: Int = 44100,
  val fftSize: Int = 1024,
  val targetUid: Int = -1,
  val updateRateMs: Int = 35,
  val dirtyThreshold: Double = 0.65,
  val glitchMode: Boolean = false,
  val killswitch: Boolean = false,
  val colorMode: String = "mixed",
  val activeBand: String = "bass",
  val staticColorHex: String = "#A33CFF",
  val masterBrightness: Double = 1.0,
  val flashbangArmed: Boolean = false,
  val bleDeviceAddress: String = "",
  val bleServiceUuid: String = "",
  val bleCharacteristicUuid: String = ""
) {
  companion object {
    fun fromMap(map: ReadableMap?): NativeSyncConfig {
      if (map == null) return NativeSyncConfig()
      return NativeSyncConfig(
        sampleRate = if (map.hasKey("sampleRate")) map.getInt("sampleRate") else 44100,
        fftSize = if (map.hasKey("fftSize")) map.getInt("fftSize") else 1024,
        targetUid = if (map.hasKey("targetUid")) map.getInt("targetUid") else -1,
        updateRateMs = if (map.hasKey("updateRateMs")) map.getInt("updateRateMs") else 35,
        dirtyThreshold = if (map.hasKey("dirtyThreshold")) map.getDouble("dirtyThreshold") else 0.65,
        glitchMode = map.hasKey("glitchMode") && map.getBoolean("glitchMode"),
        killswitch = map.hasKey("killswitch") && map.getBoolean("killswitch"),
        colorMode = if (map.hasKey("colorMode")) map.getString("colorMode") ?: "mixed" else "mixed",
        activeBand = if (map.hasKey("activeBand")) map.getString("activeBand") ?: "bass" else "bass",
        staticColorHex = if (map.hasKey("staticColorHex")) map.getString("staticColorHex") ?: "#A33CFF" else "#A33CFF",
        masterBrightness = if (map.hasKey("masterBrightness")) map.getDouble("masterBrightness") else 1.0,
        flashbangArmed = map.hasKey("flashbangArmed") && map.getBoolean("flashbangArmed"),
        bleDeviceAddress = if (map.hasKey("bleDeviceAddress")) map.getString("bleDeviceAddress") ?: "" else "",
        bleServiceUuid = if (map.hasKey("bleServiceUuid")) map.getString("bleServiceUuid") ?: "" else "",
        bleCharacteristicUuid = if (map.hasKey("bleCharacteristicUuid")) map.getString("bleCharacteristicUuid") ?: "" else ""
      )
    }
  }
}
