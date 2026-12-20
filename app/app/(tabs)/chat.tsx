import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';

import { Icon, Text } from '../../src/components';
import { DText, RoundButton, WEIGHT, useTileColors } from '../../src/components/main';
import { ScreenBackground } from '../../src/components/onboarding';
import { addMessages, clearChat, dayLabel, newId, useChat, type ChatMessage } from '../../src/chat/store';
import { setCurrentAction } from '../../src/flow/model';
import { useDesignFrame } from '../../src/layout';
import { useTheme } from '../../src/theme';

const WAVE = [4, 8, 6, 10, 5, 7, 3, 4, 8, 6, 10, 5, 7, 3];

export const REPLY_TYPED =
  'Likhe hue commands abhi demo mein hain. Awaaz wale commands (mic dabaa kar) chal rahe hain; likhna Din 4 mein judega.';

/** The user's spoken line: teal bubble, text, mini waveform and duration (design: 14.5/600, radius 20). */
function UserBubble({ m }: { m: Extract<ChatMessage, { role: 'user' }> }) {
  const { colors } = useTheme();
  const dur = m.seconds != null ? `${Math.floor(m.seconds / 60)}:${String(m.seconds % 60).padStart(2, '0')}` : null;
  return (
    <View
      testID="msg-user"
      style={{ alignSelf: 'flex-end', marginRight: 20, maxWidth: 260, backgroundColor: colors.primary, borderRadius: 20, paddingHorizontal: 16, paddingTop: 9.5, paddingBottom: dur ? 13 : 11 }}
    >
      <Text style={{ fontSize: 14.5, lineHeight: 21, fontFamily: WEIGHT[600], color: colors.onPrimary, includeFontPadding: false }}>{m.text}</Text>
      {dur ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 15, height: 10, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', height: 10 }}>
            {WAVE.map((h, i) => (
              <View key={i} style={{ width: 2.4, height: h, borderRadius: 1.2, marginRight: i === WAVE.length - 1 ? 0 : 1.6, backgroundColor: colors.onPrimary, opacity: 0.75 }} />
            ))}
          </View>
          <Text style={{ fontSize: 11, lineHeight: 14, fontFamily: WEIGHT[600], color: colors.onPrimary, opacity: 0.85, includeFontPadding: false }}>{dur}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** What Awaaz did: icon tile, title, one-line body and a green status line (300 wide card). */
function ActionCard({ m }: { m: Extract<ChatMessage, { role: 'action' }> }) {
  const { colors } = useTheme();
  const tiles = useTileColors();
  const tileBg = tiles[m.tile];
  const ink = m.tile === 'coral' ? colors.accent : m.tile === 'teal' ? colors.onPrimary : '#FFFFFF';
  return (
    <View testID="msg-action" style={{ marginLeft: 20, width: 300, height: 84, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
      <View style={{ position: 'absolute', left: 11, top: 13, width: 40, height: 40, borderRadius: 12, backgroundColor: tileBg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={m.tileIcon} size={22} color={ink} strokeWidth={1.9} />
      </View>
      <Text numberOfLines={1} style={{ position: 'absolute', left: 63, right: 12, top: 13, fontSize: 14, lineHeight: 20, fontFamily: WEIGHT[700], color: colors.text, includeFontPadding: false }}>
        {m.title}
      </Text>
      <Text numberOfLines={1} style={{ position: 'absolute', left: 63, right: 12, top: 33, fontSize: 13, lineHeight: 18, fontFamily: WEIGHT[500], color: colors.text2, includeFontPadding: false }}>
        {m.body}
      </Text>
      <View style={{ position: 'absolute', left: 63, top: 57, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Icon name="check" size={14} color={colors.success} strokeWidth={2.6} />
        <Text style={{ fontSize: 12, lineHeight: 16, fontFamily: WEIGHT[700], color: colors.success, includeFontPadding: false }}>{m.status}</Text>
      </View>
    </View>
  );
}

function AssistantBubble({ m }: { m: Extract<ChatMessage, { role: 'assistant' }> }) {
  const { colors } = useTheme();
  return (
    <View testID="msg-assistant" style={{ alignSelf: 'flex-start', marginLeft: 20, maxWidth: 294, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 15, paddingVertical: 13 }}>
      <Text style={{ fontSize: 14.5, lineHeight: 21, fontFamily: WEIGHT[500], color: colors.text, includeFontPadding: false }}>{m.text}</Text>
    </View>
  );
}

/** Screen 13: Chat history with day separators, action cards and a text/mic composer. */
export default function Chat() {
  const router = useRouter();
  const f = useDesignFrame();
  const { colors } = useTheme();
  const messages = useChat();
  const [text, setText] = useState('');
  const scroller = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    const t = setTimeout(() => scroller.current?.scrollToEnd({ animated: false }), 0);
    return () => clearTimeout(t);
  }, [messages.length]);

  const send = () => {
    const t = text.trim();
    if (!t) return;
    const now = Date.now();
    addMessages({ id: newId(), at: now, role: 'user', text: t }, { id: newId(), at: now + 1, role: 'assistant', text: REPLY_TYPED });
    setText('');
  };
  const mic = () => {
    setCurrentAction('whatsapp');
    router.push('/listening');
  };
  const more = () =>
    Alert.alert('Chat', undefined, [
      { text: 'History saaf karein', style: 'destructive', onPress: () => clearChat() },
      { text: 'Band karein', style: 'cancel' },
    ]);
  const search = () => Alert.alert('Search', 'Chat mein dhoondna Din 10 (SQLite history) ke saath aayega.');

  const rows: React.ReactNode[] = [];
  let lastDay = '';
  messages.forEach((m, i) => {
    const day = dayLabel(m.at);
    if (day !== lastDay) {
      lastDay = day;
      rows.push(
        <View key={`d-${i}`} testID="date-sep" style={{ alignSelf: 'center', height: 24, minWidth: 48, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center', marginTop: i === 0 ? 0 : 6, marginBottom: 8 }}>
          <Text style={{ fontSize: 12, lineHeight: 16, fontFamily: WEIGHT[700], color: colors.text2, includeFontPadding: false }}>{day}</Text>
        </View>,
      );
    }
    rows.push(
      <View key={m.id} style={{ marginBottom: 10 }}>
        {m.role === 'user' ? <UserBubble m={m} /> : m.role === 'action' ? <ActionCard m={m} /> : <AssistantBubble m={m} />}
      </View>,
    );
  });

  return (
    <ScreenBackground>
      <View style={{ flex: 1 }} testID="chat-screen">
        <DText f={f} x={20} y={80} size={28} weight={800} color={colors.text} lh={34} testID="title">
          Chat
        </DText>
        <RoundButton f={f} cx={306} cy={70} r={20} icon="search" iconSize={20} label="Search" testID="btn-search" onPress={search} />
        <RoundButton f={f} cx={354} cy={70} r={20} icon="more" iconSize={20} label="More" testID="btn-more" onPress={more} sw={2.4} />

        <ScrollView
          ref={scroller}
          testID="chat-list"
          style={{ position: 'absolute', left: 0, right: 0, top: f.y(112), bottom: 90 }}
          contentContainerStyle={{ paddingBottom: 6 }}
          showsVerticalScrollIndicator={false}
        >
          {messages.length === 0 ? (
            <Text testID="chat-empty" style={{ textAlign: 'center', marginTop: 60, fontSize: 14.5, lineHeight: 21, color: colors.text3, fontFamily: WEIGHT[500] }}>
              Abhi koi baat nahi hui.{'\n'}Mic dabaiye aur boliye.
            </Text>
          ) : (
            rows
          )}
        </ScrollView>

        {/* Composer */}
        <View style={{ position: 'absolute', left: 16, right: 18, bottom: 26, height: 52, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, height: 52, borderRadius: 26, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', paddingLeft: 13 }}>
            <Icon name="plus" size={22} color={colors.text3} strokeWidth={2} />
            <TextInput
              testID="composer-input"
              value={text}
              onChangeText={setText}
              onSubmitEditing={send}
              placeholder="Likhiye ya mic dabaiye…"
              placeholderTextColor={colors.text3}
              returnKeyType="send"
              style={{ flex: 1, marginLeft: 11, paddingRight: 14, fontSize: 14.5, fontFamily: WEIGHT[500], color: colors.text, padding: 0 }}
            />
          </View>
          <Pressable
            testID={text.trim() ? 'btn-send' : 'btn-mic'}
            accessibilityRole="button"
            accessibilityLabel={text.trim() ? 'Bhejein' : 'Mic'}
            onPress={text.trim() ? send : mic}
            style={{ width: 52, height: 52, borderRadius: 26, marginLeft: 4, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name={text.trim() ? 'send' : 'mic'} size={24} color="#FFFFFF" strokeWidth={2.1} />
          </Pressable>
        </View>
      </View>
    </ScreenBackground>
  );
}
