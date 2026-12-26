package expo.modules.awaazaccessibility

import android.content.ComponentName
import android.content.Context
import android.provider.Settings
import android.text.TextUtils
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Reads Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES to tell whether the user has turned on
 * the Awaaz Accessibility service (declared by plugins/withAwaazAccessibility.js).
 */
class AwaazAccessibilityModule : Module() {
  // Shared with the service (plugins/withAwaazAccessibility.js) through SharedPreferences, because
  // this library cannot see the generated service class.
  private fun prefs() = appContext.reactContext?.getSharedPreferences("awaaz_autosend", Context.MODE_PRIVATE)

  override fun definition() = ModuleDefinition {
    Name("AwaazAccessibility")

    // Day 9: after the user's "Haan", allow the service to press WhatsApp's Send button once,
    // within `windowMs`. Without this call the service never clicks anything.
    Function("armAutoSend") { windowMs: Int ->
      val p = prefs() ?: return@Function false
      p.edit()
        .putLong("armed_until", System.currentTimeMillis() + windowMs.toLong())
        .putString("result", "waiting")
        .commit()
      true
    }

    // "waiting" | "sent" | "no_button" | "none"
    Function("autoSendResult") {
      prefs()?.getString("result", "none") ?: "none"
    }

    Function("cancelAutoSend") {
      prefs()?.edit()?.putLong("armed_until", 0L)?.putString("result", "none")?.commit()
      true
    }

    Function("isServiceEnabled") { serviceClass: String ->
      val context = appContext.reactContext ?: return@Function false
      val expected = ComponentName(context.packageName, serviceClass)
      val enabled = Settings.Secure.getString(
        context.contentResolver,
        Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
      ) ?: return@Function false
      val splitter = TextUtils.SimpleStringSplitter(':')
      splitter.setString(enabled)
      for (entry in splitter) {
        val cn = ComponentName.unflattenFromString(entry) ?: continue
        if (cn == expected) return@Function true
      }
      false
    }
  }
}
