package expo.modules.awaazwake

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * "Hey Awaaz" background support.
 *  - startListening / stopListening: the microphone foreground service + the Settings switch mirror
 *    (so a reboot restarts it). While on, the service also runs the background agent (headless JS).
 *  - isRunning: whether that service is up.
 *  - bringToFront: ask Android to bring Awaaz to the screen (works only when Android allows it).
 *  - v0.2.1 Settings helpers: battery-optimization exemption, phone-maker Autostart screen.
 * Every action returns a short status code ("ok", "denied", "no_context", "blocked", "fallback", "error").
 */
class AwaazWakeModule : Module() {
  private val context: Context?
    get() = appContext.reactContext

  override fun definition() = ModuleDefinition {
    Name("AwaazWake")

    Function("startListening") {
      val ctx = context ?: return@Function "no_context"
      WakePrefs.setEnabled(ctx, true)
      AwaazWakeService.start(ctx)
    }

    Function("stopListening") {
      val ctx = context ?: return@Function "no_context"
      WakePrefs.setEnabled(ctx, false)
      try {
        if (AwaazWakeService.running) ctx.startService(Intent(ctx, AwaazWakeService::class.java).setAction(AwaazWakeService.ACTION_STOP))
        "ok"
      } catch (e: Exception) {
        "error"
      }
    }

    Function("isRunning") { AwaazWakeService.running }

    Function("bringToFront") {
      val ctx = context ?: return@Function "no_context"
      val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: return@Function "error"
      launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      try {
        ctx.startActivity(launch)
        "ok"
      } catch (e: Exception) {
        "blocked"
      }
    }

    Function("isIgnoringBatteryOptimizations") {
      val ctx = context ?: return@Function false
      if (Build.VERSION.SDK_INT < 23) return@Function true
      val pm = ctx.getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return@Function false
      pm.isIgnoringBatteryOptimizations(ctx.packageName)
    }

    Function("requestBatteryExemption") {
      val ctx = context ?: return@Function "no_context"
      if (Build.VERSION.SDK_INT < 23) return@Function "ok"
      val direct = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + ctx.packageName))
      if (openScreen(ctx, direct)) return@Function "ok"
      if (openScreen(ctx, Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))) return@Function "fallback"
      if (openScreen(ctx, appDetails(ctx))) "fallback" else "error"
    }

    Function("manufacturer") { Build.MANUFACTURER ?: "" }

    Function("openAutostartSettings") {
      val ctx = context ?: return@Function "no_context"
      for (c in AUTOSTART_SCREENS) {
        val i = Intent().setComponent(ComponentName(c.first, c.second))
        if (openScreen(ctx, i)) return@Function "ok"
      }
      if (openScreen(ctx, appDetails(ctx))) "fallback" else "error"
    }

    // App went to the background: make sure the background agent runs (the service is already in
    // the foreground, so poking it is allowed).
    OnActivityEntersBackground {
      val ctx = context ?: return@OnActivityEntersBackground
      if (WakePrefs.isEnabled(ctx) && AwaazWakeService.running) AwaazWakeService.start(ctx, AwaazWakeService.ACTION_ENSURE, foreground = false)
    }
  }

  private fun appDetails(ctx: Context) = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.packageName))

  private fun openScreen(ctx: Context, intent: Intent): Boolean {
    val activity = appContext.currentActivity
    return try {
      if (activity != null) {
        activity.startActivity(intent)
      } else {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        ctx.startActivity(intent)
      }
      true
    } catch (e: Exception) {
      false
    }
  }

  companion object {
    /** Known "Autostart / background start" screens by phone maker (first one that opens wins). */
    val AUTOSTART_SCREENS = listOf(
      "com.miui.securitycenter" to "com.miui.permcenter.autostart.AutoStartManagementActivity",
      "com.coloros.safecenter" to "com.coloros.safecenter.permission.startup.StartupAppListActivity",
      "com.coloros.safecenter" to "com.coloros.safecenter.startupapp.StartupAppListActivity",
      "com.oplus.safecenter" to "com.oplus.safecenter.permission.startup.StartupAppListActivity",
      "com.oppo.safe" to "com.oppo.safe.permission.startup.StartupAppListActivity",
      "com.vivo.permissionmanager" to "com.vivo.permissionmanager.activity.BgStartUpManagerActivity",
      "com.iqoo.secure" to "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity",
      "com.iqoo.secure" to "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager",
      "com.transsion.phonemaster" to "com.cyin.himgr.autostart.AutoStartActivity",
      "com.huawei.systemmanager" to "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity",
      "com.letv.android.letvsafe" to "com.letv.android.letvsafe.AutobootManageActivity"
    )
  }
}
