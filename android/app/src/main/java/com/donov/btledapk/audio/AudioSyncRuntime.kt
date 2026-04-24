package com.donov.btledapk.audio

import android.media.projection.MediaProjection
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.modules.core.DeviceEventManagerModule.RCTDeviceEventEmitter
import java.util.concurrent.atomic.AtomicLong
import java.util.concurrent.atomic.AtomicReference

/**
 * Shared state between [AudioSyncModule], [AudioSyncService], and capture/BLE worker threads.
 */
object AudioSyncRuntime {
  private val configRef = AtomicReference(NativeSyncConfig())
  @Volatile private var projection: MediaProjection? = null

  @Volatile private var reactContext: ReactApplicationContext? = null

  private val lastAudioFrameAt = AtomicLong(0L)
  private val lastConfigAt = AtomicLong(0L)
  private val flashbangUntilMs = AtomicLong(0L)

  @Volatile var serviceRunning: Boolean = false
  @Volatile var bleConnected: Boolean = false
  @Volatile var bleConnecting: Boolean = false
  @Volatile var audioCapturing: Boolean = false
  @Volatile var lastError: String = ""

  fun attachReactContext(ctx: ReactApplicationContext) {
    reactContext = ctx
  }

  fun attachMediaProjection(mp: MediaProjection?) {
    projection?.stop()
    projection = mp
  }

  fun getProjection(): MediaProjection? = projection

  fun updateConfig(cfg: NativeSyncConfig) {
    configRef.set(cfg)
    lastConfigAt.set(System.currentTimeMillis())
  }

  fun getConfig(): NativeSyncConfig = configRef.get()

  fun markAudioFrame() {
    lastAudioFrameAt.set(System.currentTimeMillis())
  }

  fun triggerFlashbang(durationMs: Int) {
    flashbangUntilMs.set(System.currentTimeMillis() + durationMs.coerceIn(50, 5000))
  }

  fun isFlashbangActive(): Boolean = System.currentTimeMillis() < flashbangUntilMs.get()

  fun setError(msg: String) {
    lastError = msg
  }

  fun clearError() {
    lastError = ""
  }

  fun emitFftFrame(subBass: Double, punch: Double, treble: Double, timestamp: Double) {
    val ctx = reactContext ?: return
    val params = com.facebook.react.bridge.Arguments.createMap().apply {
      putDouble("subBass", subBass)
      putDouble("punch", punch)
      putDouble("treble", treble)
      putDouble("timestamp", timestamp)
    }
    ctx.runOnUiQueueThread {
      try {
        ctx.getJSModule(RCTDeviceEventEmitter::class.java).emit("AudioSyncFftFrame", params)
      } catch (_: Exception) {
      }
    }
  }

  fun snapshotStatus(): StatusSnapshot {
    return StatusSnapshot(
      serviceRunning = serviceRunning,
      bleConnected = bleConnected,
      connecting = bleConnecting,
      audioCapturing = audioCapturing,
      lastAudioFrameAt = lastAudioFrameAt.get(),
      lastConfigUpdateAt = lastConfigAt.get(),
      lastError = lastError
    )
  }

  data class StatusSnapshot(
    val serviceRunning: Boolean,
    val bleConnected: Boolean,
    val connecting: Boolean,
    val audioCapturing: Boolean,
    val lastAudioFrameAt: Long,
    val lastConfigUpdateAt: Long,
    val lastError: String
  )
}
