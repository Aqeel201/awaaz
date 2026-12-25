package expo.modules.awaazwake

import android.content.Context

/** The Settings switch, mirrored natively so the service can restart after a reboot without JS. */
object WakePrefs {
  private const val FILE = "awaaz_wake"
  private const val KEY_ENABLED = "enabled"

  fun isEnabled(ctx: Context): Boolean = ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE).getBoolean(KEY_ENABLED, false)

  fun setEnabled(ctx: Context, on: Boolean) {
    ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().putBoolean(KEY_ENABLED, on).apply()
  }
}
