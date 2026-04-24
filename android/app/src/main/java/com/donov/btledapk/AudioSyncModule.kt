package com.donov.btledapk

import android.content.pm.PackageManager
import com.donov.btledapk.audio.AudioSyncRuntime
import com.donov.btledapk.audio.AudioSyncService
import com.donov.btledapk.audio.MediaProjectionGate
import com.donov.btledapk.audio.NativeSyncConfig
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.module.annotations.ReactModule

@ReactModule(name = AudioSyncModule.NAME)
class AudioSyncModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  init {
    AudioSyncRuntime.attachReactContext(reactContext)
  }

  override fun getName(): String = NAME

  /**
   * Installed applications (label, package name, UID). QUERY_ALL_PACKAGES in manifest for Android 11+.
   */
  @ReactMethod
  fun getInstalledAudioApps(promise: Promise) {
    try {
      val pm = reactContext.packageManager
      val installed = pm.getInstalledApplications(PackageManager.GET_META_DATA)
      val rows = ArrayList<Triple<String, String, Int>>(installed.size)
      for (app in installed) {
        val label = try {
          pm.getApplicationLabel(app).toString().trim()
        } catch (_: Exception) {
          app.packageName
        }
        if (label.isEmpty()) continue
        rows.add(Triple(label, app.packageName, app.uid))
      }
      rows.sortWith(compareBy({ it.first.lowercase() }, { it.second }))
      val out = Arguments.createArray()
      for ((label, pkg, uid) in rows) {
        val map = Arguments.createMap()
        map.putString("label", label)
        map.putString("packageName", pkg)
        map.putInt("uid", uid)
        out.pushMap(map)
      }
      promise.resolve(out)
    } catch (e: Throwable) {
      promise.reject("E_INSTALLED_APPS", e.message, e)
    }
  }

  @ReactMethod
  fun requestCapturePermission(promise: Promise) {
    val act = currentActivity
    if (act == null) {
      promise.reject("E_NO_ACTIVITY", "No activity for media projection")
      return
    }
    act.runOnUiThread {
      MediaProjectionGate.launchRequest(act, promise)
    }
  }

  @ReactMethod
  fun startCapture(config: ReadableMap?, promise: Promise) {
    AudioSyncRuntime.updateConfig(NativeSyncConfig.fromMap(config))
    AudioSyncService.start(reactContext)
    promise.resolve(null)
  }

  @ReactMethod
  fun stopCapture(promise: Promise) {
    AudioSyncService.stop(reactContext)
    AudioSyncRuntime.attachMediaProjection(null)
    promise.resolve(null)
  }

  @ReactMethod
  fun startForegroundDaemon(promise: Promise) {
    AudioSyncService.start(reactContext)
    promise.resolve(null)
  }

  @ReactMethod
  fun stopForegroundDaemon(promise: Promise) {
    AudioSyncService.stop(reactContext)
    AudioSyncRuntime.attachMediaProjection(null)
    promise.resolve(null)
  }

  @ReactMethod
  fun startNativeSync(config: ReadableMap?, promise: Promise) {
    AudioSyncRuntime.updateConfig(NativeSyncConfig.fromMap(config))
    AudioSyncService.start(reactContext)
    promise.resolve(null)
  }

  @ReactMethod
  fun stopNativeSync(promise: Promise) {
    AudioSyncService.stop(reactContext)
    AudioSyncRuntime.attachMediaProjection(null)
    promise.resolve(null)
  }

  @ReactMethod
  fun updateNativeSync(config: ReadableMap?, promise: Promise) {
    AudioSyncRuntime.updateConfig(NativeSyncConfig.fromMap(config))
    promise.resolve(null)
  }

  @ReactMethod
  fun triggerFlashbang(durationMs: Double, promise: Promise) {
    AudioSyncRuntime.triggerFlashbang(durationMs.toInt())
    promise.resolve(null)
  }

  @ReactMethod
  fun getDiagnostics(promise: Promise) {
    val projection = AudioSyncRuntime.getProjection() != null
    val map = Arguments.createMap()
    map.putBoolean("hasProjectionPermission", projection)
    map.putBoolean("isCaptureRunning", AudioSyncRuntime.audioCapturing)
    map.putInt("targetUid", AudioSyncRuntime.getConfig().targetUid)
    map.putInt("sdk", android.os.Build.VERSION.SDK_INT)
    promise.resolve(map)
  }

  @ReactMethod
  fun getNativeSyncStatus(promise: Promise) {
    val s = AudioSyncRuntime.snapshotStatus()
    val map = Arguments.createMap()
    map.putBoolean("serviceRunning", s.serviceRunning)
    map.putBoolean("bleConnected", s.bleConnected)
    map.putBoolean("connecting", s.connecting)
    map.putBoolean("audioCapturing", s.audioCapturing)
    map.putDouble("lastAudioFrameAt", s.lastAudioFrameAt.toDouble())
    map.putDouble("lastConfigUpdateAt", s.lastConfigUpdateAt.toDouble())
    map.putString("lastError", s.lastError)
    promise.resolve(map)
  }

  @ReactMethod
  fun addListener(eventName: String) {}

  @ReactMethod
  fun removeListeners(count: Double) {}

  companion object {
    const val NAME = "AudioSyncModule"
  }
}
