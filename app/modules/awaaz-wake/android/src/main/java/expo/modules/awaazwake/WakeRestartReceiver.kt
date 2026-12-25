package expo.modules.awaazwake

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Starts "Hey Awaaz" again after a phone restart, an Awaaz update, or the restart alarm set when the
 * app was swiped away, but only while the Settings switch is on. If Android refuses (Android 15 does
 * not let a microphone service start right after boot), the service shows a "tap to resume" notice.
 */
class WakeRestartReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED, ACTION_RESTART -> {
        if (!WakePrefs.isEnabled(context)) return
        if (AwaazWakeService.running && intent.action == ACTION_RESTART) return
        val r = AwaazWakeService.start(context)
        if (r != "ok") AwaazWakeService.showResumeNotification(context)
      }
    }
  }

  companion object {
    const val ACTION_RESTART = "expo.modules.awaazwake.RESTART"
  }
}
