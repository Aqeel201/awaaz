package expo.modules.awaazactions

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

/**
 * The on-screen confirm card shown over other apps (only when the user allowed
 * "Display over other apps"). Two buttons: Nahi / Haan. It closes itself after a minute.
 */
object ConfirmOverlay {
  private val main = Handler(Looper.getMainLooper())
  private var current: View? = null
  private var closer: Runnable? = null

  private fun dp(ctx: Context, v: Int): Int = (v * ctx.resources.displayMetrics.density).toInt()

  fun show(ctx: Context, title: String, body: String, yesLabel: String, onYes: () -> Unit, onNo: () -> Unit) {
    main.post {
      dismissNow(ctx)
      val wm = ctx.getSystemService(Context.WINDOW_SERVICE) as? WindowManager ?: return@post

      val card = LinearLayout(ctx)
      card.orientation = LinearLayout.VERTICAL
      card.setPadding(dp(ctx, 20), dp(ctx, 18), dp(ctx, 20), dp(ctx, 14))
      card.background = GradientDrawable().apply {
        setColor(Color.WHITE)
        cornerRadius = dp(ctx, 24).toFloat()
        setStroke(dp(ctx, 1), Color.parseColor("#D6E9E4"))
      }
      if (Build.VERSION.SDK_INT >= 21) card.elevation = dp(ctx, 12).toFloat()

      val head = TextView(ctx)
      head.text = "Awaaz pooch rahi hai"
      head.setTextColor(Color.parseColor("#0E7F71"))
      head.textSize = 12f
      card.addView(head)

      val t = TextView(ctx)
      t.text = title
      t.setTextColor(Color.parseColor("#0B1F1C"))
      t.textSize = 19f
      t.setTypeface(t.typeface, Typeface.BOLD)
      t.setPadding(0, dp(ctx, 4), 0, dp(ctx, 4))
      card.addView(t)

      val b = TextView(ctx)
      b.text = body
      b.setTextColor(Color.parseColor("#3D5A55"))
      b.textSize = 15f
      card.addView(b)

      val row = LinearLayout(ctx)
      row.orientation = LinearLayout.HORIZONTAL
      row.gravity = Gravity.END
      row.setPadding(0, dp(ctx, 12), 0, 0)
      val no = Button(ctx)
      no.text = "Nahi"
      no.isAllCaps = false
      no.setTextColor(Color.parseColor("#0B1F1C"))
      no.background = GradientDrawable().apply { setColor(Color.parseColor("#EEF5F3")); cornerRadius = dp(ctx, 20).toFloat() }
      val yes = Button(ctx)
      yes.text = yesLabel
      yes.isAllCaps = false
      yes.setTextColor(Color.WHITE)
      yes.background = GradientDrawable().apply { setColor(Color.parseColor("#0E7F71")); cornerRadius = dp(ctx, 20).toFloat() }
      val lpNo = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, dp(ctx, 44))
      lpNo.marginEnd = dp(ctx, 10)
      row.addView(no, lpNo)
      row.addView(yes, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, dp(ctx, 44)))
      card.addView(row)

      val frame = FrameLayout(ctx)
      frame.setPadding(dp(ctx, 12), 0, dp(ctx, 12), dp(ctx, 24))
      frame.addView(card)

      no.setOnClickListener {
        dismissNow(ctx)
        onNo()
      }
      yes.setOnClickListener {
        dismissNow(ctx)
        onYes()
      }

      val type = if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
      val lp = WindowManager.LayoutParams(
        WindowManager.LayoutParams.MATCH_PARENT,
        WindowManager.LayoutParams.WRAP_CONTENT,
        type,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED,
        PixelFormat.TRANSLUCENT
      )
      lp.gravity = Gravity.BOTTOM
      try {
        wm.addView(frame, lp)
        current = frame
        val r = Runnable { dismissNow(ctx) }
        closer = r
        main.postDelayed(r, 60_000)
      } catch (e: Exception) {
        current = null
      }
    }
  }

  fun dismiss(ctx: Context) {
    main.post { dismissNow(ctx) }
  }

  private fun dismissNow(ctx: Context) {
    closer?.let { main.removeCallbacks(it) }
    closer = null
    val v = current ?: return
    current = null
    try {
      (ctx.getSystemService(Context.WINDOW_SERVICE) as? WindowManager)?.removeView(v)
    } catch (e: Exception) {
    }
  }
}

/** "Nahi" on the confirm notification: close it (and the card) without doing anything. */
class ConfirmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != ACTION_CANCEL) return
    val id = intent.getIntExtra(EXTRA_ID, -1)
    if (id >= 0) BackgroundLauncher.cancel(context, id)
    ConfirmOverlay.dismiss(context)
  }

  companion object {
    const val ACTION_CANCEL = "expo.modules.awaazactions.CONFIRM_CANCEL"
    const val EXTRA_ID = "id"
  }
}
