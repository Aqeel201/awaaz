package expo.modules.awaazwake

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.SystemClock
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

/**
 * "Hey Awaaz" microphone foreground service (Day 7), and since v0.2.1 also the host of the
 * background agent: a long-running React Native headless JS task ("AwaazAgent",
 * src/background/agent.ts) that listens for the wake phrase while the app is in the background or
 * swiped away, hears the command, runs it with the same JS code the app uses, and speaks the reply.
 *
 * Staying alive: stopWithTask=false (manifest), START_STICKY, a restart alarm in onTaskRemoved, and
 * WakeRestartReceiver after a reboot / app update. Android's Force Stop kills all of this until the
 * user opens Awaaz again (Android rule; we say so in Settings).
 */
class AwaazWakeService : HeadlessJsTaskService() {
  private var stopping = false

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      stopping = true
      WakePrefs.setEnabled(this, false)
      stopForegroundCompat()
      stopSelf()
      running = false
      return START_NOT_STICKY
    }
    // A sticky restart / boot / alarm with the switch turned off: do nothing.
    if (!WakePrefs.isEnabled(this)) {
      stopSelf()
      running = false
      return START_NOT_STICKY
    }
    val wasRunning = running
    // App just went to the background: the service is already in the foreground, only make sure
    // the JS agent runs (no second startForeground from the background).
    if (intent?.action == ACTION_ENSURE && wasRunning) {
      startAgent()
      return START_STICKY
    }
    try {
      val notification = buildNotification()
      if (Build.VERSION.SDK_INT >= 30) {
        startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
      running = true
    } catch (e: Exception) {
      if (!wasRunning) {
        // Android 14+ refuses a microphone service started from the background (e.g. after a
        // reboot on Android 15, or a restart while the app is closed). Tell the user honestly; one
        // tap opens Awaaz, which starts it again.
        running = false
        showResumeNotification(this)
        stopSelf()
        return START_NOT_STICKY
      }
      // Already running in the foreground: keep going.
    }
    startAgent()
    return START_STICKY
  }

  /**
   * Start the JS agent. Called on every start command: the JS side ignores a second start while its
   * agent already runs, and this brings the agent back after it ended (JS reload after an OTA update,
   * a crash), e.g. when the app next goes to the background.
   */
  private fun startAgent() {
    try {
      startTask(HeadlessJsTaskConfig(TASK_KEY, Arguments.createMap(), 0, true))
    } catch (e: Exception) {
      // React could not start a task right now; the next start command tries again.
    }
  }

  override fun onHeadlessJsTaskFinish(taskId: Int) {
    // Unlike the base class we do NOT stop the service here: the microphone service follows the
    // Settings switch, not the JS task.
  }

  override fun onTaskRemoved(rootIntent: Intent?) {
    // Swiped away from recents: most phones keep this service (stopWithTask=false). Some (Xiaomi,
    // Oppo, Vivo, Infinix...) kill the whole app; this alarm asks Android to start us again.
    if (WakePrefs.isEnabled(this) && !stopping) scheduleRestart(this, 1500)
    super.onTaskRemoved(rootIntent)
  }

  override fun onDestroy() {
    running = false
    super.onDestroy()
  }

  private fun stopForegroundCompat() {
    if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE) else @Suppress("DEPRECATION") stopForeground(true)
  }

  private fun buildNotification(): Notification {
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= 26) {
      val channel = NotificationChannel(CHANNEL_ID, "Awaaz sun rahi hai", NotificationManager.IMPORTANCE_LOW)
      channel.description = "Jab tak yeh on hai, Awaaz 'Hey Awaaz' sunne ke liye mic use karti hai, app band ho tab bhi."
      channel.setShowBadge(false)
      nm.createNotificationChannel(channel)
    }
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL_ID) else @Suppress("DEPRECATION") Notification.Builder(this)
    builder
      .setContentTitle("Awaaz sun rahi hai")
      .setContentText("\"Hey Awaaz\" + apna kaam boliye, app band ho tab bhi. Band karne ke liye Awaaz Settings.")
      .setSmallIcon(android.R.drawable.ic_btn_speak_now)
      .setOngoing(true)
    openAppIntent(this)?.let { builder.setContentIntent(it) }
    return builder.build()
  }

  companion object {
    const val CHANNEL_ID = "awaaz_wake"
    const val RESUME_CHANNEL_ID = "awaaz_wake_resume"
    const val NOTIFICATION_ID = 7101
    const val RESUME_NOTIFICATION_ID = 7102
    const val ACTION_STOP = "expo.modules.awaazwake.STOP"
    const val ACTION_ENSURE = "expo.modules.awaazwake.ENSURE"
    const val TASK_KEY = "AwaazAgent"

    @Volatile
    var running: Boolean = false

    fun openAppIntent(ctx: Context): PendingIntent? {
      val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: return null
      val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0)
      return PendingIntent.getActivity(ctx, 0, launch, flags)
    }

    /**
     * Start (or poke) the service. Returns "ok", "denied" or "error". `foreground = false` is for
     * poking an already running foreground service (allowed: the app counts as foreground then).
     */
    fun start(ctx: Context, action: String? = null, foreground: Boolean = true): String {
      return try {
        val intent = Intent(ctx, AwaazWakeService::class.java)
        if (action != null) intent.action = action
        if (foreground && Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(intent) else ctx.startService(intent)
        "ok"
      } catch (e: SecurityException) {
        "denied"
      } catch (e: Exception) {
        // Android 12+: ForegroundServiceStartNotAllowedException from the background.
        "error"
      }
    }

    fun scheduleRestart(ctx: Context, delayMs: Long) {
      try {
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0)
        val pi = PendingIntent.getBroadcast(
          ctx,
          71,
          Intent(ctx, WakeRestartReceiver::class.java).setAction(WakeRestartReceiver.ACTION_RESTART),
          flags
        )
        val at = SystemClock.elapsedRealtime() + delayMs
        if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pi) else am.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pi)
      } catch (e: Exception) {
      }
    }

    /** "Hey Awaaz ruk gaya: tap karein" when Android would not let us start in the background. */
    fun showResumeNotification(ctx: Context) {
      try {
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= 24 && !nm.areNotificationsEnabled()) return
        if (Build.VERSION.SDK_INT >= 26) {
          nm.createNotificationChannel(NotificationChannel(RESUME_CHANNEL_ID, "Hey Awaaz ruk gaya", NotificationManager.IMPORTANCE_DEFAULT))
        }
        val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(ctx, RESUME_CHANNEL_ID) else @Suppress("DEPRECATION") Notification.Builder(ctx)
        b.setContentTitle("\"Hey Awaaz\" ruk gaya")
          .setContentText("Android ne background mein mic shuru nahi karne diya. Dobara chalane ke liye tap kar ke Awaaz kholein.")
          .setStyle(Notification.BigTextStyle().bigText("Android ne background mein mic shuru nahi karne diya (phone restart ya app band hone ke baad). Dobara chalane ke liye tap kar ke Awaaz ek dafa kholein."))
          .setSmallIcon(android.R.drawable.ic_btn_speak_now)
          .setAutoCancel(true)
        openAppIntent(ctx)?.let { b.setContentIntent(it) }
        nm.notify(RESUME_NOTIFICATION_ID, b.build())
      } catch (e: Exception) {
      }
    }
  }
}
