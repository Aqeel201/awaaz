/**
 * Registers the background agent as a React Native headless JS task ("AwaazAgent"). Imported first
 * by the app entry (index.js), so the task exists even when Android starts Awaaz with no screen
 * (service restart, phone reboot). The native side (AwaazWakeService) starts it.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppRegistry, AppState } from 'react-native';

import { AwaazActions } from '../../modules/awaaz-actions';
import { AwaazWake } from '../../modules/awaaz-wake';
import { backgroundDeps, runAction } from '../actions/execute';
import { withContact } from '../contacts/resolve';
import { parseWithMemory } from '../brain/memory';
import { infoReply } from '../brain/info';
import { weatherReply } from '../brain/weather';
import { addMessages } from '../chat/store';
import { DEFAULT_NAME, DEFAULT_VOICE, ONBOARDING_KEYS, isValidName, isVoiceId, type VoiceId } from '../onboarding/model';
import { PREFS_KEY, parsePrefs } from '../settings/prefs';
import { defaultEngine } from '../voice/stt';
import { speakReply } from '../voice/tts';
import { runAgentTask, type AgentDeps } from './agent';

export const AGENT_TASK = 'AwaazAgent';

/** Real dependencies: phone recogniser, AsyncStorage settings, the app's parser and actions, TTS. */
export function defaultAgentDeps(): AgentDeps {
  let voice: VoiceId = DEFAULT_VOICE;
  return {
    engine: defaultEngine,
    appState: {
      current: () => AppState.currentState ?? 'background',
      subscribe: cb => AppState.addEventListener('change', cb),
    },
    loadSettings: async () => {
      const kv = Object.fromEntries(await AsyncStorage.multiGet([PREFS_KEY, ONBOARDING_KEYS.done, ONBOARDING_KEYS.name, ONBOARDING_KEYS.voice]));
      const name = kv[ONBOARDING_KEYS.name];
      const v = kv[ONBOARDING_KEYS.voice];
      if (isVoiceId(v)) voice = v;
      return { enabled: parsePrefs(kv[PREFS_KEY]).wakeWord && kv[ONBOARDING_KEYS.done] === '1', name: name && isValidName(name) ? name.trim() : DEFAULT_NAME };
    },
    parse: text => parseWithMemory(text),
    run: intent => runAction(intent, backgroundDeps(AwaazActions)),
    resolve: intent => withContact(intent),
    confirm: (title, body, yes, urls) => AwaazActions?.showConfirm?.(title, body, yes, urls) ?? null,
    weather: day => weatherReply(day),
    info: intent => infoReply(intent),
    speak: text => speakReply(text, voice),
    record: (...m) => addMessages(...m),
    stopNative: () => {
      AwaazWake?.stopListening();
    },
  };
}

export const agentTask = () => runAgentTask(defaultAgentDeps);

AppRegistry.registerHeadlessTask(AGENT_TASK, () => agentTask);
