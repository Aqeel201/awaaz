/** Links that open the right app on Android (app links / custom schemes), built from spoken words. */

const enc = (s: string) => encodeURIComponent(s.trim());

/** Google search in the browser (or the Google app, if it owns google.com links). Empty → google.com. */
export const googleSearchUrl = (q?: string) => (q && q.trim() ? `https://www.google.com/search?q=${enc(q)}` : 'https://www.google.com/');

/** YouTube results; opens the YouTube app when installed (it owns youtube.com links). Empty → YouTube home. */
export const youtubeSearchUrl = (q?: string) => (q && q.trim() ? `https://www.youtube.com/results?search_query=${enc(q)}` : 'https://www.youtube.com/');

/** Play Store app search, then the web store as fallback. */
export const playStoreUrls = (q: string) => [`market://search?q=${enc(q)}&c=apps`, `https://play.google.com/store/search?q=${enc(q)}&c=apps`];

/** WhatsApp with the text typed in (user picks the chat and presses Send), then wa.me as fallback. */
export const whatsappUrls = (text?: string, number?: string) => {
  const t = text ? enc(text) : '';
  const d = number ? number.replace(/\D/g, '') : '';
  if (d) return [`whatsapp://send?phone=${d}&text=${t}`, `https://wa.me/${d}?text=${t}`];
  return [`whatsapp://send?text=${t}`, `https://wa.me/?text=${t}`];
};

/** Dialer (never places the call itself). A number, when known, is filled in. */
export const dialUrl = (number?: string) => `tel:${number ? number.replace(/[^\d+]/g, '') : ''}`;

/** SMS app with the body typed in. */
export const smsUrl = (body?: string, number?: string) => `sms:${number ? number.replace(/[^\d+]/g, '') : ''}?body=${body ? enc(body) : ''}`;
