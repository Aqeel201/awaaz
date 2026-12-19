package expo.modules.awaazaccessibility

import android.content.ComponentName
import android.provider.Settings
import android.text.TextUtils
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Reads Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES to tell whether the user has turned on
 * the Awaaz Accessibility service (declared by plugins/withAwaazAccessibility.js).
 */
class AwaazAccessibilityModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AwaazAccessibility")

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
