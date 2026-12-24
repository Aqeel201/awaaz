package expo.modules.awaazwake

import android.content.Context
import android.content.Intent
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * "Hey Awaaz" background support (Day 7).
 *  - startListening / stopListening: the microphone foreground service (visible notification).
 *  - isRunning: whether that service is up.
 *  - bringToFront: ask Android to bring Awaaz to the screen after the wake phrase was heard in the background.
 * Every function returns a short status code ("ok", "denied", "no_context", "blocked", "error").
 */
class AwaazWakeModule : Module() {
  private val context: Context?
    get() = appContext.reactContext

  override fun definition() = ModuleDefinition {
    Name("AwaazWake")

    Function("startListening") {
      val ctx = context ?: return@Function "no_context"
      try {
        val intent = Intent(ctx, AwaazWakeService::class.java)
        if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(intent) else ctx.startService(intent)
        "ok"
      } catch (e: SecurityException) {
        "denied"
      } catch (e: Exception) {
        "error"
      }
    }

    Function("stopListening") {
      val ctx = context ?: return@Function "no_context"
      try {
        ctx.startService(Intent(ctx, AwaazWakeService::class.java).setAction(AwaazWakeService.ACTION_STOP))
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
  }
}
