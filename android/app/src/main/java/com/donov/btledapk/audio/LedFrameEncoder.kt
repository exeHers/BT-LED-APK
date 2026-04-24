package com.donov.btledapk.audio

import kotlin.math.roundToInt

/**
 * Builds framed LED payload: 0x7E | payload... | 0xEF matching JS [BleEngine] framing.
 */
object LedFrameEncoder {
  fun buildFrame(cfg: NativeSyncConfig, subBass: Float, punch: Float, treble: Float): ByteArray {
    val b = (subBass * 255f).roundToInt().coerceIn(0, 255)
    val p = (punch * 255f).roundToInt().coerceIn(0, 255)
    val t = (treble * 255f).roundToInt().coerceIn(0, 255)
    val mode = when (cfg.colorMode) {
      "single" -> 1
      else -> 0
    }
    val band = when (cfg.activeBand) {
      "mids" -> 1
      "treble" -> 2
      else -> 0
    }
    val glitch = if (cfg.glitchMode) 1 else 0
    val kill = if (cfg.killswitch) 1 else 0
    val flash = if (cfg.flashbangArmed || AudioSyncRuntime.isFlashbangActive()) 1 else 0
    val bright = (cfg.masterBrightness * 255.0).roundToInt().coerceIn(0, 255)
    val rgb = parseHexRgb(cfg.staticColorHex)
    val dirty = (cfg.dirtyThreshold * 255.0).roundToInt().coerceIn(0, 255)
    val inner = byteArrayOf(
      b.toByte(),
      p.toByte(),
      t.toByte(),
      mode.toByte(),
      band.toByte(),
      glitch.toByte(),
      kill.toByte(),
      flash.toByte(),
      bright.toByte(),
      rgb[0],
      rgb[1],
      rgb[2],
      dirty.toByte()
    )
    return byteArrayOf(0x7e) + inner + byteArrayOf(0xef)
  }

  private fun parseHexRgb(hex: String): ByteArray {
    var s = hex.trim().removePrefix("#")
    if (s.length == 3) {
      s = s.map { c -> "$c$c" }.joinToString("")
    }
    if (s.length < 6) {
      return byteArrayOf(0xA3.toByte(), 0x3C.toByte(), 0xFF.toByte())
    }
    fun b(i: Int) = s.substring(i, i + 2).toInt(16).toByte()
    return try {
      byteArrayOf(b(0), b(2), b(4))
    } catch (_: Exception) {
      byteArrayOf(0xA3.toByte(), 0x3C.toByte(), 0xFF.toByte())
    }
  }
}
