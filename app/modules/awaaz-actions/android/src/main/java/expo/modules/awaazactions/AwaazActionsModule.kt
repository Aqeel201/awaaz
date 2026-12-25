package expo.modules.awaazactions

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ResolveInfo
import android.hardware.camera2.CameraAccessException
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.os.Build
import android.provider.AlarmClock
import android.provider.MediaStore
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlin.math.roundToInt

/**
 * Real phone actions for Awaaz (Day 5). Every function returns a short status code the JS side
 * turns into honest Roman Urdu ("ok", "no_app", "not_installed", "busy", "no_flash", "error"...).
 *
 *  - setAlarm / setTimer / showAlarms: hand the alarm to the phone's Clock app (AlarmClock intents).
 *  - listApps / launchApp: launcher apps on the phone, open one by package.
 *  - openSystem: camera, settings, Wi-Fi panel, Bluetooth settings, dialer.
 *  - setTorch: CameraManager.setTorchMode (needs no runtime permission).
 *  - getVolume / adjustVolume / setVolumePercent: media volume, with the system volume bar shown.
 */
class AwaazActionsModule : Module() {
  private val context: Context?
    get() = appContext.reactContext

  /**
   * Opens a screen. While an Awaaz screen is visible this is a normal start. While the app is in
   * the background (v0.2.1 "Hey Awaaz" with the app closed) it goes through BackgroundLauncher,
   * which opens it when Android allows that, or posts a tap-to-open notification ("notified").
   */
  private fun start(intent: Intent, label: String = "Awaaz"): String {
    val ctx = context ?: return "no_context"
    if (!BackgroundLauncher.appVisible(ctx)) {
      return try {
        BackgroundLauncher.launch(ctx, intent, label)
      } catch (e: SecurityException) {
        "denied"
      } catch (e: Exception) {
        "error"
      }
    }
    val activity = appContext.currentActivity
    return try {
      if (activity != null) {
        activity.startActivity(intent)
      } else {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        ctx.startActivity(intent)
      }
      "ok"
    } catch (e: ActivityNotFoundException) {
      "no_app"
    } catch (e: SecurityException) {
      "denied"
    } catch (e: Exception) {
      "error"
    }
  }

  private fun openUrl(url: String): String {
    val ctx = context ?: return "no_context"
    val intent = BackgroundLauncher.intentForUrl(ctx, url) ?: return "no_app"
    return start(intent, "Link")
  }

  private fun setAlarm(hour: Int, minute: Int, message: String, skipUi: Boolean): String {
    if (hour !in 0..23 || minute !in 0..59) return "bad_time"
    val intent = Intent(AlarmClock.ACTION_SET_ALARM)
    intent.putExtra(AlarmClock.EXTRA_HOUR, hour)
    intent.putExtra(AlarmClock.EXTRA_MINUTES, minute)
    if (message.isNotEmpty()) intent.putExtra(AlarmClock.EXTRA_MESSAGE, message)
    intent.putExtra(AlarmClock.EXTRA_SKIP_UI, skipUi)
    return start(intent, "Alarm")
  }

  private fun setTimer(seconds: Int, message: String, skipUi: Boolean): String {
    if (seconds !in 1..86400) return "bad_time"
    val intent = Intent(AlarmClock.ACTION_SET_TIMER)
    intent.putExtra(AlarmClock.EXTRA_LENGTH, seconds)
    if (message.isNotEmpty()) intent.putExtra(AlarmClock.EXTRA_MESSAGE, message)
    intent.putExtra(AlarmClock.EXTRA_SKIP_UI, skipUi)
    return start(intent, "Timer")
  }

  private fun listApps(): List<Map<String, String>> {
    val ctx = context ?: return emptyList()
    val pm = ctx.packageManager
    val main = Intent(Intent.ACTION_MAIN)
    main.addCategory(Intent.CATEGORY_LAUNCHER)
    val found: List<ResolveInfo> = try {
      if (Build.VERSION.SDK_INT >= 33) {
        pm.queryIntentActivities(main, PackageManager.ResolveInfoFlags.of(0L))
      } else {
        pm.queryIntentActivities(main, 0)
      }
    } catch (e: Exception) {
      emptyList()
    }
    val seen = HashSet<String>()
    val out = ArrayList<Map<String, String>>()
    for (info in found) {
      val pkg = info.activityInfo?.packageName ?: continue
      if (pkg == ctx.packageName || !seen.add(pkg)) continue
      out.add(mapOf("label" to info.loadLabel(pm).toString(), "package" to pkg))
    }
    return out
  }

  private fun launchApp(pkg: String): String {
    val ctx = context ?: return "no_context"
    val intent = ctx.packageManager.getLaunchIntentForPackage(pkg) ?: return "not_installed"
    val label = try {
      ctx.packageManager.getApplicationLabel(ctx.packageManager.getApplicationInfo(pkg, 0)).toString()
    } catch (e: Exception) {
      "App"
    }
    return start(intent, label)
  }

  private fun openSystem(kind: String): String {
    return when (kind) {
      "camera" -> start(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA), "Camera")
      "settings" -> start(Intent(Settings.ACTION_SETTINGS), "Settings")
      "wifi" -> {
        val panel = if (Build.VERSION.SDK_INT >= 29) start(Intent(Settings.Panel.ACTION_WIFI), "Wi-Fi") else "no_app"
        if (panel == "ok" || panel == "notified") panel else start(Intent(Settings.ACTION_WIFI_SETTINGS), "Wi-Fi")
      }
      "bluetooth" -> {
        val screen = start(Intent(Settings.ACTION_BLUETOOTH_SETTINGS), "Bluetooth")
        if (screen == "ok" || screen == "notified") screen else start(Intent(Settings.ACTION_SETTINGS), "Settings")
      }
      "dialer" -> start(Intent(Intent.ACTION_DIAL), "Dialer")
      "alarms" -> start(Intent(AlarmClock.ACTION_SHOW_ALARMS), "Clock")
      else -> "unknown_kind"
    }
  }

  private fun setTorch(on: Boolean): String {
    val ctx = context ?: return "no_context"
    val cm = ctx.getSystemService(Context.CAMERA_SERVICE) as? CameraManager ?: return "no_flash"
    return try {
      val ids = cm.cameraIdList
      val back = ids.firstOrNull { id ->
        val c = cm.getCameraCharacteristics(id)
        c.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true &&
          c.get(CameraCharacteristics.LENS_FACING) == CameraCharacteristics.LENS_FACING_BACK
      }
      val id = back ?: ids.firstOrNull { cm.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true }
      if (id == null) {
        "no_flash"
      } else {
        cm.setTorchMode(id, on)
        "ok"
      }
    } catch (e: CameraAccessException) {
      "busy"
    } catch (e: Exception) {
      "error"
    }
  }

  private fun audio(): AudioManager? = context?.getSystemService(Context.AUDIO_SERVICE) as? AudioManager

  private fun volumeState(am: AudioManager?, status: String): Map<String, Any> {
    if (am == null) return mapOf("status" to "no_audio", "level" to 0, "max" to 0, "muted" to false)
    val stream = AudioManager.STREAM_MUSIC
    return mapOf(
      "status" to status,
      "level" to am.getStreamVolume(stream),
      "max" to am.getStreamMaxVolume(stream),
      "muted" to am.isStreamMute(stream)
    )
  }

  private fun adjustVolume(direction: String, steps: Int): Map<String, Any> {
    val am = audio() ?: return volumeState(null, "no_audio")
    val stream = AudioManager.STREAM_MUSIC
    val ui = AudioManager.FLAG_SHOW_UI
    val n = steps.coerceIn(1, 15)
    val status = try {
      when (direction) {
        "up" -> {
          for (i in 1..n) am.adjustStreamVolume(stream, AudioManager.ADJUST_RAISE, if (i == n) ui else 0)
          "ok"
        }
        "down" -> {
          for (i in 1..n) am.adjustStreamVolume(stream, AudioManager.ADJUST_LOWER, if (i == n) ui else 0)
          "ok"
        }
        "mute" -> {
          am.adjustStreamVolume(stream, AudioManager.ADJUST_MUTE, ui)
          "ok"
        }
        "unmute" -> {
          am.adjustStreamVolume(stream, AudioManager.ADJUST_UNMUTE, ui)
          "ok"
        }
        "max" -> {
          am.adjustStreamVolume(stream, AudioManager.ADJUST_UNMUTE, 0)
          am.setStreamVolume(stream, am.getStreamMaxVolume(stream), ui)
          "ok"
        }
        else -> "bad_direction"
      }
    } catch (e: SecurityException) {
      "denied"
    } catch (e: Exception) {
      "error"
    }
    return volumeState(am, status)
  }

  private fun setVolumePercent(percent: Int): Map<String, Any> {
    val am = audio() ?: return volumeState(null, "no_audio")
    val stream = AudioManager.STREAM_MUSIC
    val status = try {
      val max = am.getStreamMaxVolume(stream)
      val target = (percent.coerceIn(0, 100) * max / 100.0).roundToInt()
      if (target > 0) am.adjustStreamVolume(stream, AudioManager.ADJUST_UNMUTE, 0)
      am.setStreamVolume(stream, target, AudioManager.FLAG_SHOW_UI)
      "ok"
    } catch (e: SecurityException) {
      "denied"
    } catch (e: Exception) {
      "error"
    }
    return volumeState(am, status)
  }

  override fun definition() = ModuleDefinition {
    Name("AwaazActions")

    Function("setAlarm") { hour: Int, minute: Int, message: String, skipUi: Boolean ->
      setAlarm(hour, minute, message, skipUi)
    }
    Function("setTimer") { seconds: Int, message: String, skipUi: Boolean ->
      setTimer(seconds, message, skipUi)
    }
    Function("listApps") { ->
      listApps()
    }
    Function("launchApp") { pkg: String ->
      launchApp(pkg)
    }
    Function("openSystem") { kind: String ->
      openSystem(kind)
    }
    Function("setTorch") { on: Boolean ->
      setTorch(on)
    }
    Function("getVolume") { ->
      volumeState(audio(), "ok")
    }
    Function("adjustVolume") { direction: String, steps: Int ->
      adjustVolume(direction, steps)
    }
    Function("setVolumePercent") { percent: Int ->
      setVolumePercent(percent)
    }
    // v0.2.1: background commands.
    Function("openUrl") { url: String ->
      openUrl(url)
    }
    Function("showConfirm") { title: String, body: String, yesLabel: String, urls: List<String> ->
      val ctx = context ?: return@Function "no_context"
      BackgroundLauncher.showConfirm(ctx, title, body, yesLabel, urls)
    }
    Function("backgroundAccess") { ->
      val ctx = context
      if (ctx == null) {
        mapOf("accessibility" to false, "overlay" to false, "visible" to false)
      } else {
        mapOf(
          "accessibility" to BackgroundLauncher.accessibilityOn(ctx),
          "overlay" to BackgroundLauncher.canOverlay(ctx),
          "visible" to BackgroundLauncher.appVisible(ctx)
        )
      }
    }
    Function("openOverlaySettings") { ->
      val ctx = context ?: return@Function "no_context"
      BackgroundLauncher.openOverlaySettings(ctx)
    }
  }
}
