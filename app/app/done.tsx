import { Redirect, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { TabBar } from '../src/components';
import { DIcon, DText, DesignOrb, FloatCard, SuggestChip, AppHeader, useTileColors } from '../src/components/main';
import { ScreenBackground } from '../src/components/onboarding';
import { runAction, type ActionResult } from '../src/actions/execute';
import { addMessages, newId } from '../src/chat/store';
import { SUGGESTIONS, clock12, getActionResult, getCurrentAction, setActionResult, setHeard, startLive } from '../src/flow/model';
import { useDesignFrame } from '../src/layout';
import { useTheme } from '../src/theme';

export const UNDO_SECONDS = 5;

/**
 * Screen 12: result. Shows what REALLY happened (src/actions/execute.ts result): opened / set /
 * switched, or failed with the reason. "Undo · 5s" only when the action can be put back
 * (torch, volume). Also writes the exchange to the chat history.
 */
export default function Done() {
  const router = useRouter();
  const f = useDesignFrame();
  const { colors } = useTheme();
  const tiles = useTileColors();
  const action = getCurrentAction();
  const d = action.done;
  const [result, setResult] = useState<ActionResult | null>(getActionResult);
  const [left, setLeft] = useState(UNDO_SECONDS);
  const [time] = useState(() => clock12(new Date()));
  const logged = useRef(false);

  useEffect(() => {
    if (!d || !action.chat || logged.current) return;
    logged.current = true;
    const now = Date.now();
    const r = getActionResult();
    addMessages(
      { id: newId(), at: now, role: 'user', text: action.chat.heard, seconds: 3 },
      {
        id: newId(),
        at: now,
        role: 'action',
        title: action.chat.cardTitle,
        body: r ? r.title : action.chat.cardBody,
        status: `${r ? r.status : action.chat.status} · ${time}`,
        tileIcon: r && !r.ok ? 'info' : action.chat.tileIcon,
        tile: r && !r.ok ? 'coral' : action.chat.tile,
      },
    );
  }, [d, action, time]);

  const undo = async () => {
    const u = result?.undo;
    if (!u) return;
    setLeft(0);
    const r = await runAction(u);
    setActionResult(r);
    setResult({ ...r, undo: undefined });
  };
  const ask = (phrase: string) => {
    startLive();
    setHeard(phrase);
    router.replace('/thinking');
  };

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft(l => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  if (!d) return <Redirect href="/" />;
  const ok = result ? result.ok : true;
  const shown = result
    ? { title: result.title, sub: result.sub, line: result.line, status: result.status }
    : { title: d.title, sub: d.sub, line: d.receiptLine, status: d.receiptStatus };
  const tile = ok ? tiles[d.tile] : colors.surface2;
  const ink = !ok ? colors.accent : d.tile === 'teal' ? colors.onPrimary : '#FFFFFF';
  const canUndo = !!result?.undo && left > 0;

  return (
    <ScreenBackground>
      <View style={{ flex: 1 }} testID="done-screen">
        <AppHeader f={f} />
        <DesignOrb f={f} cx={195} cy={270} body={96} state={ok ? 'done' : 'idle'} />
        <DText f={f} x={195} y={438} size={30} weight={800} color={colors.text} align="center" w={350} lh={38} testID="result-title">
          {shown.title}
        </DText>
        <DText f={f} x={195} y={466} size={15} weight={500} color={colors.text2} align="center" w={350} lh={21} lines={2} testID="result-sub">
          {shown.sub}
        </DText>

        <FloatCard f={f} x={20} y={494} w={350} h={82} rx={20} testID="receipt-card" />
        <View style={{ position: 'absolute', left: f.x(34), top: f.y(513), width: 44 * f.kx, height: 44 * f.kx, borderRadius: 14, backgroundColor: tile }} />
        <DIcon f={f} x={45} y={524} scale={0.9167} name={ok ? d.tileIcon : 'info'} color={ink} sw={1.9} />
        <DText f={f} x={92} y={530} size={13.5} weight={600} color={colors.text} lines={1} testID="receipt-message">
          {shown.line}
        </DText>
        <DText f={f} x={92} y={551} size={12} weight={600} color={ok ? colors.success : colors.accent} testID="receipt-status">
          {`${shown.status} · ${time}`}
        </DText>

        {canUndo ? (
          <Pressable testID="undo-pill" accessibilityRole="button" accessibilityLabel={`Undo, ${left} second`} onPress={undo}>
            <View style={{ position: 'absolute', left: f.x(133), top: f.y(592), width: f.x(124), height: 36 * f.ky, borderRadius: 18, backgroundColor: colors.surface2 }} />
            <DIcon f={f} x={149} y={601} scale={0.75} name="undo" color={colors.text} sw={2} />
            <DText f={f} x={173} y={615} size={13.5} weight={700} color={colors.text} testID="undo-label">
              {`Undo · ${left}s`}
            </DText>
          </Pressable>
        ) : null}

        <DText f={f} x={20} y={664} size={13} weight={700} color={colors.text3}>
          Aur kuch?
        </DText>
        <SuggestChip f={f} x={20} y={676} w={159.5} h={38} icon="sun" label={SUGGESTIONS.torch} testID="next-torch" onPress={() => ask(SUGGESTIONS.torch)} />
        <SuggestChip f={f} x={187.5} y={676} w={148.5} h={38} icon="bell" label="10 min reminder" testID="next-reminder" onPress={() => ask(SUGGESTIONS.reminder)} />
      </View>
      <TabBar active="awaaz" onTabPress={t => router.replace(t === 'awaaz' ? '/' : t === 'chat' ? '/chat' : '/routines')} onMicPress={() => { startLive(); router.replace('/listening'); }} />
    </ScreenBackground>
  );
}
