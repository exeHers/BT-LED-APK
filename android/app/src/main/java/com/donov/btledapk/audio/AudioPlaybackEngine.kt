package com.donov.btledapk.audio

import android.annotation.SuppressLint
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioPlaybackCaptureConfiguration
import android.media.AudioRecord
import android.media.projection.MediaProjection
import android.os.Build
import kotlin.math.max
import kotlin.math.min

/**
 * AudioPlaybackCapture: reads PCM 16-bit and feeds [FftEngine] for band energies.
 */
class AudioPlaybackEngine {
  private var record: AudioRecord? = null
  private var scratch: ShortArray = ShortArray(2048)

  @SuppressLint("MissingPermission")
  fun start(projection: MediaProjection, cfg: NativeSyncConfig): Boolean {
    stop()
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      AudioSyncRuntime.setError("Audio playback capture requires Android 10+")
      return false
    }
    val usage = AudioAttributes.USAGE_MEDIA
    val builder = AudioPlaybackCaptureConfiguration.Builder(projection)
      .addMatchingUsage(usage)
    if (cfg.targetUid > 0) {
      builder.addMatchingUid(cfg.targetUid)
    }
    val captureConfig = builder.build()
    val channelMask = AudioFormat.CHANNEL_IN_STEREO
    val encoding = AudioFormat.ENCODING_PCM_16BIT
    val format = AudioFormat.Builder()
      .setEncoding(encoding)
      .setSampleRate(cfg.sampleRate)
      .setChannelMask(channelMask)
      .build()
    val minBuf = AudioRecord.getMinBufferSize(cfg.sampleRate, channelMask, encoding)
    val bufSize = max(minBuf, cfg.fftSize * 8)
    val rec = AudioRecord.Builder()
      .setAudioPlaybackCaptureConfig(captureConfig)
      .setAudioFormat(format)
      .setBufferSizeInBytes(bufSize)
      .build()
    if (rec.state != AudioRecord.STATE_INITIALIZED) {
      rec.release()
      AudioSyncRuntime.setError("AudioRecord failed to initialize")
      return false
    }
    scratch = ShortArray(max(cfg.fftSize, 1024))
    record = rec
    rec.startRecording()
    AudioSyncRuntime.audioCapturing = true
    AudioSyncRuntime.clearError()
    return true
  }

  fun stop() {
    try {
      record?.stop()
    } catch (_: Exception) {
    }
    try {
      record?.release()
    } catch (_: Exception) {
    }
    record = null
    AudioSyncRuntime.audioCapturing = false
  }

  /**
   * Blocks until [fftSize] samples read (or returns zeros if record missing).
   */
  fun readBandEnergies(cfg: NativeSyncConfig): Triple<Float, Float, Float> {
    val rec = record ?: return Triple(0f, 0f, 0f)
    val need = cfg.fftSize
    if (scratch.size < need) {
      scratch = ShortArray(need)
    }
    var got = 0
    while (got < need) {
      val n = rec.read(scratch, got, need - got)
      if (n <= 0) break
      got += n
    }
    if (got < need) {
      return Triple(0f, 0f, 0f)
    }
    return FftEngine.bandEnergies(scratch, 0, need, cfg.sampleRate, cfg.fftSize)
  }
}
