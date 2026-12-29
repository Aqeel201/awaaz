import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';

import { Icon } from '../src/components';
import { AppHeader, DText, DesignOrb, FloatCard } from '../src/components/main';
import { ScreenBackground } from '../src/components/onboarding';
import { runAction } from '../src/actions/execute';
import { intentToAction } from '../src/brain';
import { parseWithMemory } from '../src/brain/memory';
import { withContact } from '../src/contacts/resolve';
import { isDirect } from '../src/brain/toAction';
import { infoReply } from '../src/brain/info';
import { weatherReply } from '../src/brain/weather';
import { runRoutine } from '../src/routines/run';
import { addMessages, newId } from '../src/chat/store';
import { getCurrentAction, getHeard, isLive, isOnline, setActionObject, setActionResult } from '../src/flow/model';
import { useDesignFrame } from '../src/layout';
import { useTheme } from '../src/theme';

/** Time each thinking step is shown (the parsing itself is instant; the steps are for the eye). */
export const STEP_MS = 650;

function Spinner({ cx, cy, f }: { cx: number; cy: number; f: ReturnType<typeof useDesignFrame> }) {
  const { colors } = useTheme();
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spin]);
  const d = 26 * f.kx;
  return (
    <Animated.View
      testID="step-spinner"
      style={{
        position: 'absolute',
        left: f.x(cx - 13),
        top: f.y(cy - 13),
        width: d,
        height: d,
        borderRadius: d / 2,
        borderWidth: 3 * f.kx,
        borderColor: colors.border,
        borderTopColor: colors.primary,
        transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
      }}
    />
  );
}

/** Screen 10: Thinking. "Aap ne kaha", orb, "Ek lamha" pill, three progress steps, Cancel. */
export default function Thinking() {
  const router = useRouter();
  const f = useDesignFrame();
  const { colors } = useTheme();
  const live = useRef(isLive()).current;
  const [parsed, setParsed] = useState(!live); // live: the heard sentence is still being turned into an action
  const action = getCurrentAction();
  const [progress, setProgress] = useState(0); // 0..3: how many steps are finished
  const [online, setOnline] = useState<boolean | null>(!live && !action.needsInternet ? true : null);
  const cancelled = useRef(false);

  // Real command: offline rules first, Gemini (through the proxy) for what the rules cannot place.
  useEffect(() => {
    if (!live) return;
    let alive = true;
    const text = getHeard();
    parseWithMemory(text).then(async intent => {
      if (!alive) return;
      // Day 8: call / SMS / WhatsApp show the real contact (and number) when exactly one matches.
      const found = intent.type === 'call' || intent.type === 'sms' || intent.type === 'whatsapp' ? await withContact(intent) : intent;
      if (!alive) return;
      const a = intentToAction(found, text);
      if (a.weatherDay) {
        const reply = await weatherReply(a.weatherDay);
        if (!alive) return;
        const now = Date.now();
        addMessages({ id: newId(), at: now, role: 'user', text }, { id: newId(), at: now + 1, role: 'assistant', text: reply });
      }
      if (a.answer && a.intent) {
        const reply = await infoReply(a.intent);
        if (!alive) return;
        const now = Date.now();
        addMessages({ id: newId(), at: now, role: 'user', text }, { id: newId(), at: now + 1, role: 'assistant', text: reply });
      }
      if (a.routineId) {
        const reply = await runRoutine(a.routineId);
        if (!alive) return;
        const now = Date.now();
        addMessages({ id: newId(), at: now, role: 'user', text }, { id: newId(), at: now + 1, role: 'assistant', text: reply });
      }
      setActionObject(a);
      setParsed(true);
    });
    return () => {
      alive = false;
    };
  }, [live]);

  useEffect(() => {
    if (!parsed) return;
    if (!action.needsInternet) {
      setOnline(true);
      return;
    }
    let alive = true;
    isOnline().then(ok => alive && setOnline(ok));
    return () => {
      alive = false;
    };
  }, [parsed, action.needsInternet]);

  useEffect(() => {
    if (online === false) {
      if (!cancelled.current) router.replace('/offline');
      return;
    }
    if (online === null) return;
    if (progress < 3) {
      const t = setTimeout(() => setProgress(p => p + 1), STEP_MS);
      return () => clearTimeout(t);
    }
    if (cancelled.current) return;
    // Day 5: commands that need no confirmation run now, for real; Done shows what really happened.
    if (!action.confirm && action.intent && isDirect(action.kind)) {
      let alive = true;
      runAction(action.intent).then(r => {
        if (!alive || cancelled.current) return;
        setActionResult(r);
        router.replace('/done');
      });
      return () => {
        alive = false;
      };
    }
    router.replace(action.confirm ? '/confirm' : action.done ? '/done' : '/chat');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, online]);

  const cancel = () => {
    cancelled.current = true;
    router.replace('/');
  };

  const heard = `“${live && !parsed ? getHeard() : action.phrase}”`;
  const parts = heard.split(' ');
  const cut = parts.length > 6 ? Math.ceil(parts.length * 0.58) : parts.length;
  const heardText = parts.length > 6 ? `${parts.slice(0, cut).join(' ')}\n${parts.slice(cut).join(' ')}` : heard;
  const rowY = [606, 648, 690];

  return (
    <ScreenBackground>
      <View style={{ flex: 1 }} testID="thinking-screen">
        <AppHeader f={f} />
        <DText f={f} x={195} y={140} size={12.5} weight={700} color={colors.text3} align="center" w={300}>
          Aap ne kaha
        </DText>
        <DText f={f} x={195} y={168} size={17} weight={600} color={colors.text} align="center" w={350} lh={24} lines={2} testID="heard-text">
          {heardText}
        </DText>

        <DesignOrb f={f} cx={195} cy={360} body={92} state="thinking" />

        <FloatCard f={f} x={133} y={500} w={124} h={40} rx={20} testID="thinking-pill">
          {[1, 0.6, 0.3].map((o, i) => (
            <View key={i} style={{ position: 'absolute', left: (24 + i * 10 - 3.5) * f.kx - 1, top: 16.5 * f.ky - 1, width: 7 * f.kx, height: 7 * f.kx, borderRadius: 3.5 * f.kx, backgroundColor: colors.primary, opacity: o }} />
          ))}
        </FloatCard>
        <DText f={f} x={189} y={525} size={14} weight={700} color={colors.text}>
          Ek lamha
        </DText>

        <FloatCard f={f} x={20} y={572} w={350} h={152} rx={20} testID="progress-steps" />
        {action.steps.map((label, i) => {
          const state = progress > i ? 'done' : progress === i ? 'active' : 'pending';
          const cy = rowY[i];
          return (
            <View key={i} testID={`step-${i + 1}-${state}`}>
              {state === 'done' ? (
                <View style={{ position: 'absolute', left: f.x(36), top: f.y(cy - 12), width: 24 * f.kx, height: 24 * f.kx, borderRadius: 12 * f.kx, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="check" size={16} color={colors.success} strokeWidth={2.6} />
                </View>
              ) : state === 'active' ? (
                <Spinner f={f} cx={48} cy={cy} />
              ) : (
                <View style={{ position: 'absolute', left: f.x(38), top: f.y(cy - 10), width: 20 * f.kx, height: 20 * f.kx, borderRadius: 10 * f.kx, borderWidth: 3 * f.kx, borderColor: colors.border }} />
              )}
              <DText f={f} x={72} y={cy + 5} size={14} weight={600} color={state === 'done' ? colors.text : colors.text2}>
                {label}
              </DText>
            </View>
          );
        })}

        <Pressable testID="btn-cancel" accessibilityRole="button" accessibilityLabel="Cancel" onPress={cancel} hitSlop={12} style={{ position: 'absolute', left: f.x(95), width: f.x(200), top: f.y(750), height: 32 * f.ky }} />
        <DText f={f} x={195} y={770} size={15} weight={700} color={colors.text2} align="center" w={200}>
          Cancel
        </DText>
      </View>
    </ScreenBackground>
  );
}
