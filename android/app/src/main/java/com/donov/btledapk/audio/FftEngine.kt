package com.donov.btledapk.audio

import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * Radix-2 Cooley–Tukey FFT (n must be power of 2). Used for sub-bass / punch / treble band energy.
 */
object FftEngine {
  fun nextPowerOfTwo(n: Int): Int {
    var v = 1
    while (v < n) v = v shl 1
    return v
  }

  fun computeMagnitudes(samples: FloatArray, n: Int): FloatArray {
    require(n >= 4 && (n and (n - 1)) == 0) { "FFT size must be power of 2" }
    val real = FloatArray(n)
    val imag = FloatArray(n)
    for (i in 0 until min(samples.size, n)) {
      val w = (0.54 - 0.46 * cos(2.0 * PI * i / (n - 1))).toFloat()
      real[i] = samples[i] * w
    }
    fftInPlace(real, imag)
    val mags = FloatArray(n / 2)
    for (k in 0 until n / 2) {
      mags[k] = hypot(real[k].toDouble(), imag[k].toDouble()).toFloat()
    }
    return mags
  }

  /** Returns (subBass, punch, treble) roughly in 0..1 after log scaling. */
  fun bandEnergies(
    pcm16: ShortArray,
    offset: Int,
    length: Int,
    sampleRate: Int,
    fftSize: Int
  ): Triple<Float, Float, Float> {
    val n = nextPowerOfTwo(fftSize.coerceIn(256, 4096))
    val buf = FloatArray(n)
    val end = min(offset + length, pcm16.size)
    var j = 0
    var i = offset
    while (i < end && j < n) {
      buf[j++] = pcm16[i].toFloat() / 32768f
      i++
    }
    if (j < n) return Triple(0f, 0f, 0f)
    val mags = computeMagnitudes(buf, n)
    val binHz = sampleRate.toFloat() / n
    fun bandSum(f0: Float, f1: Float): Float {
      val k0 = max(1, (f0 / binHz).roundToInt())
      val k1 = min(mags.size - 1, (f1 / binHz).roundToInt())
      var s = 0f
      for (k in k0..k1) s += mags[k]
      return s / (k1 - k0 + 1).coerceAtLeast(1)
    }
    val sub = bandSum(20f, 60f)
    val punch = bandSum(60f, 250f)
    val treble = bandSum(4000f, min(16000f, sampleRate / 2f - 500f))
    fun norm(x: Float): Float {
      val db = 20f * log10(max(1e-8, x))
      return (db + 60f) / 60f
    }
    return Triple(norm(sub), norm(punch), norm(treble))
  }

  private fun fftInPlace(re: FloatArray, im: FloatArray) {
    val n = re.size
    var j = 0
    for (i in 1 until n) {
      var bit = n shr 1
      while (j and bit != 0) {
        j = j xor bit
        bit = bit shr 1
      }
      j = j xor bit
      if (i < j) {
        val tr = re[i]
        re[i] = re[j]
        re[j] = tr
        val ti = im[i]
        im[i] = im[j]
        im[j] = ti
      }
    }
    var len = 2
    while (len <= n) {
      val half = len / 2
      val ang = (-2.0 * PI / len).toFloat()
      val wlenR = cos(ang.toDouble()).toFloat()
      val wlenI = sin(ang.toDouble()).toFloat()
      for (i in 0 until n step len) {
        var wr = 1f
        var wi = 0f
        for (k in 0 until half) {
          val ip = i + k + half
          val tr = wr * re[ip] - wi * im[ip]
          val ti = wr * im[ip] + wi * re[ip]
          val ur = re[i + k]
          val ui = im[i + k]
          re[ip] = ur - tr
          im[ip] = ui - ti
          re[i + k] = ur + tr
          im[i + k] = ui + ti
          val nwr = wr * wlenR - wi * wlenI
          wi = wr * wlenI + wi * wlenR
          wr = nwr
        }
      }
      len = len shl 1
    }
  }
}
