package com.donov.btledapk.audio

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.media.projection.MediaProjectionManager
import com.facebook.react.bridge.Promise

/**
 * Bridges MainActivity.onActivityResult into MediaProjection acquisition for AudioPlaybackCapture.
 */
object MediaProjectionGate {
  private const val REQUEST_MEDIA_PROJECTION = 0xA501

  private var pendingPromise: Promise? = null

  fun launchRequest(activity: Activity, promise: Promise) {
    if (pendingPromise != null) {
      promise.reject("E_PROJECTION_BUSY", "Media projection request already in progress")
      return
    }
    pendingPromise = promise
    val mgr = activity.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
    activity.startActivityForResult(mgr.createScreenCaptureIntent(), REQUEST_MEDIA_PROJECTION)
  }

  fun handleActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?): Boolean {
    if (requestCode != REQUEST_MEDIA_PROJECTION) return false
    val promise = pendingPromise
    pendingPromise = null
    if (promise == null) return true
    if (resultCode == Activity.RESULT_OK && data != null) {
      val mgr = activity.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
      val projection = mgr.getMediaProjection(resultCode, data)
      AudioSyncRuntime.attachMediaProjection(projection)
      promise.resolve(null)
    } else {
      promise.reject("E_PROJECTION_DENIED", "Media projection permission denied")
    }
    return true
  }
}
