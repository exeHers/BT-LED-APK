package com.donov.btledapk

import android.content.pm.PackageManager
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

  override fun getName(): String = NAME

  /**
   * Installed applications visible to this app (label, package name, UID).
   * Requires QUERY_ALL_PACKAGES (or appropriate <queries>) on Android 11+ for full visibility.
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
    promise.resolve(null)
  }

  @ReactMethod
  fun startCapture(config: ReadableMap?, promise: Promise) {
    promise.resolve(null)
  }

  @ReactMethod
  fun stopCapture(promise: Promise) {
    promise.resolve(null)
  }

  @ReactMethod
  fun startForegroundDaemon(promise: Promise) {
    promise.resolve(null)
  }

  @ReactMethod
  fun stopForegroundDaemon(promise: Promise) {
    promise.resolve(null)
  }

  @ReactMethod
  fun startNativeSync(config: ReadableMap?, promise: Promise) {
    promise.resolve(null)
  }

  @ReactMethod
  fun stopNativeSync(promise: Promise) {
    promise.resolve(null)
  }

  @ReactMethod
  fun updateNativeSync(config: ReadableMap?, promise: Promise) {
    promise.resolve(null)
  }

  @ReactMethod
  fun triggerFlashbang(durationMs: Double, promise: Promise) {
    promise.resolve(null)
  }

  @ReactMethod
  fun getDiagnostics(promise: Promise) {
    val map = Arguments.createMap()
    map.putBoolean("hasProjectionPermission", false)
    map.putBoolean("isCaptureRunning", false)
    map.putInt("targetUid", -1)
    map.putInt("sdk", android.os.Build.VERSION.SDK_INT)
    promise.resolve(map)
  }

  @ReactMethod
  fun getNativeSyncStatus(promise: Promise) {
    val map = Arguments.createMap()
    map.putBoolean("serviceRunning", false)
    map.putBoolean("bleConnected", false)
    map.putBoolean("connecting", false)
    map.putBoolean("audioCapturing", false)
    map.putDouble("lastAudioFrameAt", 0.0)
    map.putDouble("lastConfigUpdateAt", 0.0)
    map.putString("lastError", "")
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
