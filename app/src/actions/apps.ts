/**
 * "YouTube kholo" → which app to open. Spoken names (Roman Urdu, Urdu, Hindi, English, common
 * misspellings) map to Android package names; anything else is matched against the labels of the
 * apps actually installed on the phone; if nothing matches we offer a Play Store search.
 */
import type { InstalledApp, SystemScreen } from '../../modules/awaaz-actions';

export interface KnownApp {
  key: string;
  /** Name shown back to the user. */
  label: string;
  /** Packages to try in order (stock app first, then lite / OEM variants). */
  packages: string[];
  /** Built-in screens opened by a system intent instead of a package. */
  system?: SystemScreen;
  /** Spoken names, already normalised by `appKey` (no spaces). */
  aliases: string[];
}

export const KNOWN_APPS: KnownApp[] = [
  { key: 'whatsapp', label: 'WhatsApp', packages: ['com.whatsapp', 'com.whatsapp.w4b'], aliases: ['whatsapp', 'watsapp', 'whatsap', 'watsap', 'whatapp', 'واٹسایپ', 'وٹسایپ', 'व्हाट्सएप', 'वॉट्सऐप'] },
  { key: 'whatsapp_business', label: 'WhatsApp Business', packages: ['com.whatsapp.w4b'], aliases: ['whatsappbusiness', 'business'] },
  { key: 'youtube', label: 'YouTube', packages: ['com.google.android.youtube', 'app.revanced.android.youtube'], aliases: ['youtube', 'utube', 'youtub', 'yutub', 'یوٹیوب', 'यूट्यूब'] },
  { key: 'yt_music', label: 'YouTube Music', packages: ['com.google.android.apps.youtube.music'], aliases: ['youtubemusic', 'ytmusic'] },
  { key: 'facebook', label: 'Facebook', packages: ['com.facebook.katana', 'com.facebook.lite'], aliases: ['facebook', 'fb', 'fesbuk', 'facebuk', 'فیسبک', 'फेसबुक'] },
  { key: 'messenger', label: 'Messenger', packages: ['com.facebook.orca', 'com.facebook.mlite'], aliases: ['messenger', 'masenger'] },
  { key: 'instagram', label: 'Instagram', packages: ['com.instagram.android', 'com.instagram.lite'], aliases: ['instagram', 'insta', 'انسٹاگرام', 'इंस्टाग्राम'] },
  { key: 'tiktok', label: 'TikTok', packages: ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill', 'com.zhiliaoapp.musically.go'], aliases: ['tiktok', 'tictoc', 'tiktak', 'ٹکٹاک', 'टिकटॉक'] },
  { key: 'snapchat', label: 'Snapchat', packages: ['com.snapchat.android'], aliases: ['snapchat', 'snap'] },
  { key: 'telegram', label: 'Telegram', packages: ['org.telegram.messenger', 'org.telegram.messenger.web'], aliases: ['telegram'] },
  { key: 'imo', label: 'imo', packages: ['com.imo.android.imoim', 'com.imo.android.imous'], aliases: ['imo'] },
  { key: 'x', label: 'X (Twitter)', packages: ['com.twitter.android'], aliases: ['twitter', 'x'] },
  { key: 'linkedin', label: 'LinkedIn', packages: ['com.linkedin.android'], aliases: ['linkedin'] },
  { key: 'chrome', label: 'Chrome', packages: ['com.android.chrome'], aliases: ['chrome', 'krome', 'browser', 'کروم', 'क्रोम'] },
  { key: 'google', label: 'Google', packages: ['com.google.android.googlequicksearchbox'], aliases: ['google', 'گوگل', 'गूगल'] },
  { key: 'gmail', label: 'Gmail', packages: ['com.google.android.gm'], aliases: ['gmail', 'email', 'mail', 'جیمیل'] },
  { key: 'maps', label: 'Google Maps', packages: ['com.google.android.apps.maps'], aliases: ['maps', 'map', 'googlemaps', 'naqsha', 'نقشہ'] },
  { key: 'playstore', label: 'Play Store', packages: ['com.android.vending'], aliases: ['playstore', 'play', 'store', 'googleplay'] },
  { key: 'photos', label: 'Photos', packages: ['com.google.android.apps.photos'], aliases: ['photos', 'googlephotos'] },
  { key: 'gallery', label: 'Gallery', packages: ['com.transsion.gallery', 'com.android.gallery3d', 'com.sec.android.gallery3d', 'com.miui.gallery', 'com.coloros.gallery3d', 'com.vivo.gallery', 'com.google.android.apps.photos'], aliases: ['gallery', 'galary', 'gallary', 'tasveerein', 'tasveer', 'گیلری', 'गैलरी'] },
  { key: 'calculator', label: 'Calculator', packages: ['com.google.android.calculator', 'com.transsion.calculator', 'com.android.calculator2', 'com.sec.android.app.popupcalculator', 'com.miui.calculator'], aliases: ['calculator', 'calc', 'کیلکولیٹر', 'कैलकुलेटर'] },
  { key: 'clock', label: 'Clock', packages: ['com.google.android.deskclock', 'com.transsion.deskclock', 'com.android.deskclock', 'com.sec.android.app.clockpackage'], aliases: ['clock', 'ghari', 'ghadi', 'گھڑی', 'घड़ी'], system: 'alarms' },
  { key: 'calendar', label: 'Calendar', packages: ['com.google.android.calendar', 'com.transsion.calendar', 'com.android.calendar'], aliases: ['calendar', 'calender', 'کیلنڈر'] },
  { key: 'contacts', label: 'Contacts', packages: ['com.google.android.contacts', 'com.android.contacts', 'com.samsung.android.app.contacts'], aliases: ['contacts', 'contact', 'رابطے'] },
  { key: 'messages', label: 'Messages', packages: ['com.google.android.apps.messaging', 'com.android.mms', 'com.samsung.android.messaging'], aliases: ['messages', 'sms', 'msg', 'messaging'] },
  { key: 'files', label: 'Files', packages: ['com.google.android.apps.nbu.files', 'com.transsion.filemanagerx', 'com.android.documentsui'], aliases: ['files', 'filemanager', 'file'] },
  { key: 'drive', label: 'Google Drive', packages: ['com.google.android.apps.docs'], aliases: ['drive', 'googledrive'] },
  { key: 'meet', label: 'Google Meet', packages: ['com.google.android.apps.tachyon', 'com.google.android.apps.meetings'], aliases: ['meet', 'googlemeet'] },
  { key: 'zoom', label: 'Zoom', packages: ['us.zoom.videomeetings'], aliases: ['zoom'] },
  { key: 'spotify', label: 'Spotify', packages: ['com.spotify.music', 'com.spotify.lite'], aliases: ['spotify'] },
  { key: 'netflix', label: 'Netflix', packages: ['com.netflix.mediaclient'], aliases: ['netflix'] },
  { key: 'jazzcash', label: 'JazzCash', packages: ['com.techlogix.mobilinkcustomer'], aliases: ['jazzcash', 'jazz'] },
  { key: 'easypaisa', label: 'Easypaisa', packages: ['pk.com.telenor.phoenix'], aliases: ['easypaisa', 'easypesa', 'izipaisa'] },
  { key: 'daraz', label: 'Daraz', packages: ['com.daraz.android'], aliases: ['daraz'] },
  { key: 'foodpanda', label: 'foodpanda', packages: ['com.global.foodpanda.android'], aliases: ['foodpanda', 'panda'] },
  { key: 'careem', label: 'Careem', packages: ['com.careem.acma'], aliases: ['careem', 'kareem'] },
  { key: 'indrive', label: 'inDrive', packages: ['sinet.startup.inDriver'], aliases: ['indrive', 'indriver'] },
  { key: 'uber', label: 'Uber', packages: ['com.ubercab'], aliases: ['uber'] },
  { key: 'truecaller', label: 'Truecaller', packages: ['com.truecaller'], aliases: ['truecaller'] },
  { key: 'camera', label: 'Camera', packages: [], system: 'camera', aliases: ['camera', 'kamera', 'cam', 'کیمرہ', 'کیمرا', 'कैमरा'] },
  { key: 'settings', label: 'Settings', packages: [], system: 'settings', aliases: ['settings', 'setting', 'setings', 'سیٹنگز', 'سیٹنگ', 'सेटिंग्स', 'सेटिंग'] },
  { key: 'phone', label: 'Phone', packages: [], system: 'dialer', aliases: ['phone', 'dialer', 'dialpad', 'fon', 'فون', 'फोन'] },
];

/** "You Tube app" → "youtube": lower case, no spaces / punctuation / filler words. */
export function appKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/(^|\s)(app|ko|ka|ki|zara|please|wala|wali|application)(?=\s|$)/g, ' ')
    .replace(/[\s\-_.'"’“”,!?؟،]+/g, '')
    .trim();
}

export type AppTarget =
  | { kind: 'system'; screen: SystemScreen; label: string; packages: string[] }
  | { kind: 'package'; packages: string[]; label: string }
  | { kind: 'store'; query: string; label: string };

/**
 * Picks what to open. `installed` is the phone's launcher list (empty when unknown): a known app
 * keeps only the packages that are installed (if the list is known), then installed labels are
 * matched (exact, starts-with, contains), and finally a Play Store search.
 */
export function resolveApp(spoken: string, installed: InstalledApp[] = []): AppTarget {
  const key = appKey(spoken);
  const label = spoken.trim() || 'App';
  if (!key) return { kind: 'store', query: label, label };
  const have = new Set(installed.map(a => a.package));
  const known = KNOWN_APPS.find(a => a.aliases.includes(key)) ?? KNOWN_APPS.find(a => key.length >= 4 && a.aliases.some(al => al.length >= 4 && (key.startsWith(al) || al.startsWith(key))));
  if (known) {
    const pkgs = installed.length ? known.packages.filter(p => have.has(p)) : known.packages;
    if (known.system) return { kind: 'system', screen: known.system, label: known.label, packages: pkgs };
    if (pkgs.length) return { kind: 'package', packages: pkgs, label: known.label };
  }
  if (installed.length) {
    const scored = installed
      .map(a => ({ a, k: appKey(a.label) }))
      .map(({ a, k }) => ({ a, score: k === key ? 3 : (key.length >= 3 && k.startsWith(key)) || (k.length >= 3 && key.startsWith(k)) ? 2 : key.length >= 3 && k.includes(key) ? 1 : 0, len: k.length }))
      .filter(x => x.score > 0 && x.len > 0)
      .sort((x, y) => y.score - x.score || x.len - y.len);
    if (scored.length) return { kind: 'package', packages: [scored[0].a.package], label: scored[0].a.label };
  }
  return { kind: 'store', query: known?.label ?? label, label: known?.label ?? label };
}
