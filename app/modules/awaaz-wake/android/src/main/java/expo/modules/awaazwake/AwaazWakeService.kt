package expo.modules.awaazwake

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder

/**
 * Foreground service with a visible notification ("Awaaz sun rahi hai"). It records nothing itself:
 * its only job is to keep Awaaz's process (and the JS speech listener) alive and allowed to use the
 * microphone while the app is in the background. Android requires the notification.
 */
class AwaazWakeService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      stopForegroundCompat()
      stopSelf()
      running = false
      return START_NOT_STICKY
    }
    val notification = buildNotification()
    try {
      if (Build.VERSION.SDK_INT >= 30) {
        startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
      running = true
    } catch (e: Exception) {
      // Android 14 refuses a microphone service when the mic permission is missing.
      running = false
      stopSelf()
    }
    return START_NOT_STICKY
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
      channel.description = "Jab tak yeh on hai, Awaaz 'Hey Awaaz' sunne ke liye mic use karti hai."
      channel.setShowBadge(false)
      nm.createNotificationChannel(channel)
    }
    val launch = packageManager.getLaunchIntentForPackage(packageName)
    val open = if (launch != null) {
      val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0)
      PendingIntent.getActivity(this, 0, launch, flags)
    } else null
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL_ID) else @Suppress("DEPRECATION") Notification.Builder(this)
    builder
      .setContentTitle("Awaaz sun rahi hai")
      .setContentText("\"Hey Awaaz\" kehne par jaag jaaongi. Band karne ke liye Awaaz Settings kholein.")
      .setSmallIcon(android.R.drawable.ic_btn_speak_now)
      .setOngoing(true)
    if (open != null) builder.setContentIntent(open)
    return builder.build()
  }

  companion object {
    const val CHANNEL_ID = "awaaz_wake"
    const val NOTIFICATION_ID = 7101
    const val ACTION_STOP = "expo.modules.awaazwake.STOP"

    @Volatile
    var running: Boolean = false
  }
}
