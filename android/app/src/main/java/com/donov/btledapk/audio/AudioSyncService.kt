package com.donov.btledapk.audio

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.donov.btledapk.MainActivity
import com.donov.btledapk.R

class AudioSyncService : Service() {
  private var worker: Thread? = null
  @Volatile private var running = false

  private val audioEngine = AudioPlaybackEngine()
  private val bleWriter = BleGattWriter(this)

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    createChannel()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_STOP -> {
        stopSelfInternal()
        return START_NOT_STICKY
      }
      else -> startForegroundInternal()
    }
    return START_STICKY
  }

  private fun startForegroundInternal() {
    if (running) return
    val notification = buildNotification()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
    AudioSyncRuntime.serviceRunning = true
    running = true
    bleWriter.startWritePump()
    worker = Thread({ runLoop() }, "audio-sync-worker").also { it.start() }
  }

  private fun stopSelfInternal() {
    running = false
    worker?.interrupt()
    worker = null
    audioEngine.stop()
    bleWriter.stopWritePump()
    bleWriter.disconnect()
    AudioSyncRuntime.serviceRunning = false
    stopForeground(STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  override fun onDestroy() {
    running = false
    audioEngine.stop()
    bleWriter.stopWritePump()
    bleWriter.disconnect()
    AudioSyncRuntime.serviceRunning = false
    super.onDestroy()
  }

  private fun runLoop() {
    while (running) {
      val cfg = AudioSyncRuntime.getConfig()
      val projection = AudioSyncRuntime.getProjection()
      if (projection == null) {
        Thread.sleep(200)
        continue
      }
      if (audioEngine.start(projection, cfg)) {
        break
      }
      Thread.sleep(500)
    }
    if (!running) {
      audioEngine.stop()
      return
    }
    bleWriter.updateTarget(
      AudioSyncRuntime.getConfig().bleDeviceAddress,
      AudioSyncRuntime.getConfig().bleServiceUuid,
      AudioSyncRuntime.getConfig().bleCharacteristicUuid
    )
    bleWriter.connectIfNeeded()

    while (running) {
      try {
        val cfg = AudioSyncRuntime.getConfig()
        bleWriter.updateTarget(cfg.bleDeviceAddress, cfg.bleServiceUuid, cfg.bleCharacteristicUuid)
        if (!AudioSyncRuntime.bleConnected && !AudioSyncRuntime.bleConnecting) {
          bleWriter.connectIfNeeded()
        }
        val (sub, punch, treble) = audioEngine.readBandEnergies(cfg)
        AudioSyncRuntime.markAudioFrame()
        val now = System.currentTimeMillis().toDouble()
        AudioSyncRuntime.emitFftFrame(sub.toDouble(), punch.toDouble(), treble.toDouble(), now)
        if (cfg.bleDeviceAddress.isNotBlank() &&
          cfg.bleServiceUuid.isNotBlank() &&
          cfg.bleCharacteristicUuid.isNotBlank() &&
          AudioSyncRuntime.bleConnected
        ) {
          val frame = LedFrameEncoder.buildFrame(cfg, sub, punch, treble)
          bleWriter.enqueuePayload(frame)
        }
        Thread.sleep(cfg.updateRateMs.coerceIn(10, 500).toLong())
      } catch (_: InterruptedException) {
        break
      } catch (e: Exception) {
        AudioSyncRuntime.setError(e.message ?: "sync loop error")
        Thread.sleep(300)
      }
    }
    audioEngine.stop()
  }

  private fun createChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val mgr = getSystemService(NotificationManager::class.java)
      val ch = NotificationChannel(CHANNEL_ID, "Audio sync", NotificationManager.IMPORTANCE_LOW)
      mgr.createNotificationChannel(ch)
    }
  }

  private fun buildNotification(): Notification {
    val launch = PendingIntent.getActivity(
      this,
      0,
      Intent(this, MainActivity::class.java),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    )
    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle(getString(R.string.audio_sync_notification_title))
      .setContentText(getString(R.string.audio_sync_notification_text))
      .setSmallIcon(android.R.drawable.ic_lock_silent_mode_off)
      .setContentIntent(launch)
      .setOngoing(true)
      .build()
  }

  companion object {
    private const val CHANNEL_ID = "audio_sync_channel"
    private const val NOTIFICATION_ID = 0xB71E
    const val ACTION_STOP = "com.donov.btledapk.audio.STOP"

    fun start(context: Context) {
      val i = Intent(context, AudioSyncService::class.java)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(i)
      } else {
        context.startService(i)
      }
    }

    fun stop(context: Context) {
      val i = Intent(context, AudioSyncService::class.java).apply { action = ACTION_STOP }
      context.startService(i)
    }
  }
}
