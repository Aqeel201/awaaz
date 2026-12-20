/**
 * "Check for updates" (Settings): over-the-air JS/UI updates through expo-updates + EAS Update
 * (channel "production", runtime = app version), and app/build info for the Settings screen.
 * A native change still needs a new APK from GitHub Releases (RELEASES_URL).
 */
import * as Application from 'expo-application';
import * as Updates from 'expo-updates';

export const RELEASES_URL = 'https://github.com/Aqeel201/awaaz/releases';

/** Short line under the app info; also the string the first test OTA changed. */
export const ABOUT_TEXT = 'Awaaz: Urdu, Hindi aur Roman Urdu mein bol kar phone chalayein. Skardu se, mohabbat ke saath. (OTA update #2 ✓)';

export type UpdatePhase = 'idle' | 'checking' | 'downloading' | 'ready' | 'uptodate' | 'disabled' | 'error';

export interface UpdateState {
  phase: UpdatePhase;
  error?: string;
}

/** Roman Urdu text for each phase. */
export const PHASE_TEXT: Record<UpdatePhase, string> = {
  idle: 'Naya update check karein',
  checking: 'Update dhoond raha hai…',
  downloading: 'Naya update mil gaya! Download ho raha hai…',
  ready: 'Naya update mil gaya! App dobara khul rahi hai…',
  uptodate: 'App up to date hai ✓',
  disabled: 'Is build mein OTA updates band hain (dev build). GitHub se naya APK lein.',
  error: 'Update check nahi ho saka. Internet check kar ke dobara koshish karein.',
};

/** The expo-updates calls used here (tests pass a fake). */
export interface UpdatesApi {
  isEnabled: boolean;
  checkForUpdateAsync(): Promise<{ isAvailable: boolean }>;
  fetchUpdateAsync(): Promise<{ isNew: boolean }>;
  reloadAsync(): Promise<void>;
}

export const defaultUpdatesApi: UpdatesApi = {
  get isEnabled() {
    return Updates.isEnabled;
  },
  checkForUpdateAsync: () => Updates.checkForUpdateAsync(),
  fetchUpdateAsync: () => Updates.fetchUpdateAsync(),
  reloadAsync: () => Updates.reloadAsync(),
};

/**
 * check → (if available) fetch → reload. Reports each phase through onPhase and resolves with
 * the last phase reached ('uptodate', 'ready', 'disabled' or 'error').
 */
export async function checkAndApplyUpdate(onPhase: (s: UpdateState) => void, api: UpdatesApi = defaultUpdatesApi): Promise<UpdatePhase> {
  if (!api.isEnabled) {
    onPhase({ phase: 'disabled' });
    return 'disabled';
  }
  try {
    onPhase({ phase: 'checking' });
    const check = await api.checkForUpdateAsync();
    if (!check.isAvailable) {
      onPhase({ phase: 'uptodate' });
      return 'uptodate';
    }
    onPhase({ phase: 'downloading' });
    const fetched = await api.fetchUpdateAsync();
    if (!fetched.isNew) {
      onPhase({ phase: 'uptodate' });
      return 'uptodate';
    }
    onPhase({ phase: 'ready' });
    await api.reloadAsync();
    return 'ready';
  } catch (e) {
    onPhase({ phase: 'error', error: e instanceof Error ? e.message : String(e) });
    return 'error';
  }
}

export interface AppInfo {
  version: string;
  versionCode: string;
  runtimeVersion: string;
  channel: string;
  /** "Embedded (APK)" or the OTA update id. */
  updateId: string;
  updateCreatedAt: string | null;
}

export function getAppInfo(): AppInfo {
  const embedded = Updates.isEmbeddedLaunch;
  return {
    version: Application.nativeApplicationVersion ?? '—',
    versionCode: Application.nativeBuildVersion ?? '—',
    runtimeVersion: Updates.runtimeVersion ?? '—',
    channel: Updates.channel ?? '—',
    updateId: Updates.updateId ? (embedded ? `${Updates.updateId} (APK ke andar)` : Updates.updateId) : 'APK ke andar (embedded)',
    updateCreatedAt: Updates.createdAt ? Updates.createdAt.toISOString() : null,
  };
}
