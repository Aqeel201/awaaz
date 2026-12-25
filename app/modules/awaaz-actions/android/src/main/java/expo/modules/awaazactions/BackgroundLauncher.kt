package expo.modules.awaazactions

import android.app.ActivityManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.View
import android.view.WindowManager
import java.util.concurrent.atomic.AtomicInteger

/**
 * Starting screens while Awaaz is in the background (v0.2.1, "Hey Awaaz" with the app closed).
 *
 * Android 10+ blocks background apps from opening activities. It still allows it when:
 *  - the user enabled Awaaz in Accessibility (the system binds our AccessibilityService), or
 *  - the user granted "Display over other apps" (Android 15+ also wants a visible overlay window,
 *    so we show a 1-pixel overlay for a moment), or
 *  - the user taps one of our notifications.
 * Otherwise we post a heads-up notification the user taps to open the thing. We never pretend:
 * the status says "notified" in that case, and JS tells the user to tap it.
 */
object BackgroundLauncher {
  const val CHANNEL_TAP = "awaaz_tap"
  const val CHANNEL_CONFIRM = "awaaz_confirm"
  private val ids = AtomicInteger(7300)
  private val main = Handler(Looper.getMainLooper())

  fun nextId(): Int = ids.incrementAndGet()

  /** Is an Awaaz activity on screen right now? */
  fun appVisible(ctx: Context): Boolean {
    return try {
      val info = ActivityManager.RunningAppProcessInfo()
      ActivityManager.getMyMemoryState(info)
      info.importance <= ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND
    } catch (e: Exception) {
      false
    }
  }

  fun accessibilityOn(ctx: Context): Boolean {
    return try {
      val enabled = Settings.Secure.getString(ctx.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
      enabled.split(':').any { it.startsWith(ctx.packageName + "/") }
    } catch (e: Exception) {
      false
    }
  }

  fun canOverlay(ctx: Context): Boolean = Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(ctx)

  /** VIEW / DIAL / SENDTO intent for a link, or null when no app on the phone takes it. */
  fun intentForUrl(ctx: Context, url: String): Intent? {
    val uri = try {
      Uri.parse(url)
    } catch (e: Exception) {
      return null
    }
    val intent = when (uri.scheme?.lowercase()) {
      "tel" -> Intent(Intent.ACTION_DIAL, uri)
      "sms", "smsto" -> {
        val body = uri.getQueryParameter("body")
        val number = url.substringAfter(':').substringBefore('?')
        Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:$number")).apply { if (!body.isNullOrEmpty()) putExtra("sms_body", body) }
      }
      else -> Intent(Intent.ACTION_VIEW, uri)
    }
    return if (intent.resolveActivity(ctx.packageManager) != null) intent else null
  }

  /**
   * Open `intent` from the background. "ok" (opened), "notified" (a tap-to-open notification is up),
   * "no_app", "no_notify" (notifications are off, so nothing could be shown) or "error".
   */
  fun launch(ctx: Context, intent: Intent, label: String): String {
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val viaAccessibility = accessibilityOn(ctx)
    val viaOverlay = !viaAccessibility && canOverlay(ctx)
    if (viaAccessibility || viaOverlay) {
      try {
        if (viaOverlay && Build.VERSION.SDK_INT >= 35) {
          flashOverlay(ctx) { tryStart(ctx, intent) }
        } else {
          ctx.startActivity(intent)
        }
        return "ok"
      } catch (e: ActivityNotFoundException) {
        return "no_app"
      } catch (e: Exception) {
        // fall through to the notification
      }
    }
    return notifyTap(ctx, intent, label)
  }

  private fun tryStart(ctx: Context, intent: Intent) {
    try {
      ctx.startActivity(intent)
    } catch (e: Exception) {
      // nothing else to do from here
    }
  }

  /** Android 15+: an app with "Display over other apps" may open screens only while its overlay is visible. */
  private fun flashOverlay(ctx: Context, then: () -> Unit) {
    main.post {
      val wm = ctx.getSystemService(Context.WINDOW_SERVICE) as? WindowManager
      if (wm == null) {
        then()
        return@post
      }
      val v = View(ctx)
      val type = if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
      val lp = WindowManager.LayoutParams(
        1,
        1,
        type,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
        PixelFormat.TRANSLUCENT
      )
      val added = try {
        wm.addView(v, lp)
        true
      } catch (e: Exception) {
        false
      }
      main.postDelayed({ then() }, 250)
      if (added) main.postDelayed({ try { wm.removeView(v) } catch (e: Exception) {} }, 2500)
    }
  }

  fun ensureChannels(ctx: Context) {
    if (Build.VERSION.SDK_INT < 26) return
    val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val tap = NotificationChannel(CHANNEL_TAP, "Awaaz ke kaam", NotificationManager.IMPORTANCE_HIGH)
    tap.description = "Jab app band ho aur Android Awaaz ko koi app kholne na de, to yahan tap kar ke kholein."
    nm.createNotificationChannel(tap)
    val confirm = NotificationChannel(CHANNEL_CONFIRM, "Call / message confirm", NotificationManager.IMPORTANCE_HIGH)
    confirm.description = "Call, SMS ya WhatsApp se pehle Awaaz yahan poochti hai. Haan dabaye baghair kuch nahi hota."
    nm.createNotificationChannel(confirm)
  }

  private fun notificationsOn(ctx: Context): Boolean {
    val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    return if (Build.VERSION.SDK_INT >= 24) nm.areNotificationsEnabled() else true
  }

  private fun builder(ctx: Context, channel: String): Notification.Builder =
    if (Build.VERSION.SDK_INT >= 26) Notification.Builder(ctx, channel) else @Suppress("DEPRECATION") Notification.Builder(ctx).setPriority(Notification.PRIORITY_HIGH)

  private fun piFlags(): Int = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0)

  private fun notifyTap(ctx: Context, intent: Intent, label: String): String {
    if (!notificationsOn(ctx)) return "no_notify"
    return try {
      ensureChannels(ctx)
      val id = nextId()
      val pi = PendingIntent.getActivity(ctx, id, intent, piFlags())
      val b = builder(ctx, CHANNEL_TAP)
        .setSmallIcon(android.R.drawable.ic_btn_speak_now)
        .setContentTitle("$label: kholne ke liye tap karein")
        .setContentText("App band thi, is liye Android ne Awaaz ko khud kholne nahi diya.")
        .setContentIntent(pi)
        .setAutoCancel(true)
        .setCategory(Notification.CATEGORY_REMINDER)
      if (Build.VERSION.SDK_INT >= 26) b.setTimeoutAfter(10 * 60 * 1000L)
      (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).notify(id, b.build())
      "notified"
    } catch (e: Exception) {
      "error"
    }
  }

  /**
   * Ask before a call / SMS / WhatsApp while the app is closed: a heads-up notification with
   * Haan / Nahi, plus an on-screen card when "Display over other apps" is allowed.
   * Haan only OPENS the dialer / SMS app / WhatsApp with things filled in; the user still sends.
   * Returns "overlay", "notification", "no_app", "no_notify" or "error".
   */
  fun showConfirm(ctx: Context, title: String, body: String, yesLabel: String, urls: List<String>): String {
    val intent = urls.firstNotNullOfOrNull { intentForUrl(ctx, it) } ?: return "no_app"
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val id = nextId()
    var posted = false
    if (notificationsOn(ctx)) {
      try {
        ensureChannels(ctx)
        val yes = PendingIntent.getActivity(ctx, id, intent, piFlags())
        val no = PendingIntent.getBroadcast(
          ctx,
          id,
          Intent(ctx, ConfirmReceiver::class.java).setAction(ConfirmReceiver.ACTION_CANCEL).putExtra(ConfirmReceiver.EXTRA_ID, id),
          piFlags()
        )
        val b = builder(ctx, CHANNEL_CONFIRM)
          .setSmallIcon(android.R.drawable.ic_dialog_info)
          .setContentTitle(title)
          .setContentText(body)
          .setStyle(Notification.BigTextStyle().bigText(body))
          .setCategory(Notification.CATEGORY_MESSAGE)
          .setAutoCancel(true)
          .addAction(Notification.Action.Builder(null, "Nahi", no).build())
          .addAction(Notification.Action.Builder(null, yesLabel, yes).build())
        if (Build.VERSION.SDK_INT >= 26) b.setTimeoutAfter(2 * 60 * 1000L)
        (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).notify(id, b.build())
        posted = true
      } catch (e: Exception) {
        posted = false
      }
    }
    if (canOverlay(ctx)) {
      ConfirmOverlay.show(ctx, title, body, yesLabel, onYes = {
        cancel(ctx, id)
        tryStart(ctx, intent)
      }, onNo = { cancel(ctx, id) })
      return "overlay"
    }
    return if (posted) "notification" else if (!notificationsOn(ctx)) "no_notify" else "error"
  }

  fun cancel(ctx: Context, id: Int) {
    try {
      (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(id)
    } catch (e: Exception) {
    }
  }

  fun openOverlaySettings(ctx: Context): String {
    if (Build.VERSION.SDK_INT < 23) return "ok"
    val i = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + ctx.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return try {
      ctx.startActivity(i)
      "ok"
    } catch (e: Exception) {
      try {
        ctx.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        "fallback"
      } catch (e2: Exception) {
        "error"
      }
    }
  }
}
