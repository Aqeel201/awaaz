import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { runAction } from '../src/actions/execute';
import { intentToAction } from '../src/brain';
import { Button, Text } from '../src/components';
import { AppHeader, DIcon, DText, DesignOrb, WEIGHT, useTileColors } from '../src/components/main';
import { ScreenBackground } from '../src/components/onboarding';
import { clock12, getCurrentAction, setActionObject, setActionResult } from '../src/flow/model';
import { useDesignFrame } from '../src/layout';
import { useTheme } from '../src/theme';

/**
 * Screen 11: confirm sheet. Nothing is opened, sent or called before the user says yes.
 * Edit / Badlein change the name and the message in place (Day 5); "Haan" runs the real action
 * (src/actions/execute.ts) and Done shows what really happened.
 */
export default function Confirm() {
  const router = useRouter();
  const f = useDesignFrame();
  const { colors } = useTheme();
  const tiles = useTileColors();
  const [action, setAction] = useState(getCurrentAction);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draftName, setDraftName] = useState(action.intent?.contact ?? '');
  const [draftMsg, setDraftMsg] = useState(action.intent?.message ?? action.confirm?.message ?? '');
  const c = action.confirm;
  if (!c) return <Redirect href="/" />;
  const cancel = () => router.replace('/');
  const startEdit = () => setEditing(true);
  const saveEdit = () => {
    const base = action.intent;
    if (base) {
      const name = draftName.trim() || undefined;
      const renamed = name !== base.contact;
      // A changed name drops the old number; execute looks the new name up again.
      const edited = { ...base, contact: name, message: draftMsg.trim() || undefined };
      if (renamed) delete edited.number;
      const next = intentToAction(edited, action.phrase);
      setActionObject(next);
      setAction(next);
    }
    setEditing(false);
  };
  const send = async () => {
    if (busy) return;
    const intent = action.intent;
    if (!intent) {
      router.replace('/');
      return;
    }
    setBusy(true);
    const r = await runAction(intent);
    setActionResult(r);
    router.replace('/done');
  };
  const isCall = action.kind === 'call';
  const tile = tiles[c.tile];
  const ink = c.tile === 'teal' ? colors.onPrimary : '#FFFFFF';
  const time = clock12(new Date());

  return (
    <ScreenBackground>
      <View style={{ flex: 1 }} testID="confirm-screen">
        <AppHeader f={f} />
        <DesignOrb f={f} cx={195} cy={220} body={64} state="idle" testID="orb-mini" />

        <Pressable testID="scrim" accessibilityLabel="Band karein" onPress={cancel} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#0B1110', opacity: 0.28 }} />

        {/* Sheet */}
        <View
          testID="confirm-sheet"
          style={{ position: 'absolute', left: 0, right: 0, top: f.y(330), bottom: 0, borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: colors.surface }}
        />
        <View style={{ position: 'absolute', left: f.x(173), top: f.y(340), width: 44 * f.kx, height: 5, borderRadius: 2.5, backgroundColor: colors.border }} />

        <View style={{ position: 'absolute', left: f.x(24), top: f.y(364), width: 44 * f.kx, height: 44 * f.kx, borderRadius: 14, backgroundColor: tile }} />
        <DIcon f={f} x={35} y={375} scale={0.9167} name={c.tileIcon} color={ink} sw={1.9} />
        <DText f={f} x={80} y={382} size={16} weight={800} color={colors.text} testID="action-title">
          {c.title}
        </DText>
        <DText f={f} x={80} y={401} size={12.5} weight={500} color={colors.text2} testID="action-sub">
          {c.sub}
        </DText>

        <View testID="recipient" style={{ position: 'absolute', left: f.x(20), top: f.y(428), width: f.x(350), height: 64 * f.ky, borderRadius: 18, backgroundColor: colors.surface2 }} />
        <View style={{ position: 'absolute', left: f.x(34), top: f.y(440), width: 40 * f.kx, height: 40 * f.kx, borderRadius: 20 * f.kx, backgroundColor: c.recipient.color, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 18, lineHeight: 24, fontFamily: WEIGHT[700], color: '#FFFFFF', includeFontPadding: false }}>{c.recipient.initial}</Text>
        </View>
        {editing ? (
          <TextInput
            testID="edit-name"
            value={draftName}
            onChangeText={setDraftName}
            placeholder="Naam (jaise Ammi)"
            placeholderTextColor={colors.text3}
            autoFocus
            style={{ position: 'absolute', left: f.x(86), top: f.y(440), width: f.x(200), height: 24 * f.ky, padding: 0, fontSize: 15.5, fontFamily: WEIGHT[700], color: colors.text, borderBottomWidth: 1, borderBottomColor: colors.primary }}
          />
        ) : (
          <DText f={f} x={86} y={456} size={15.5} weight={700} color={colors.text} testID="recipient-name">
            {c.recipient.name}
          </DText>
        )}
        <DText f={f} x={86} y={475} size={12.5} weight={500} color={colors.text2} testID="recipient-number">
          {c.recipient.number}
        </DText>
        <Pressable testID="recipient-change" accessibilityRole="button" accessibilityLabel="Badlein" hitSlop={10} onPress={startEdit} style={{ position: 'absolute', left: f.x(292), width: f.x(60), top: f.y(448), height: 32 * f.ky }} />
        <DText f={f} x={352} y={466} size={13} weight={700} color={colors.primary} align="right" w={80}>
          Badlein
        </DText>

        {!isCall && (c.message || editing) ? (
          <>
            <View testID="message-preview" style={{ position: 'absolute', left: f.x(20), top: f.y(510), width: f.x(350), height: 76 * f.ky, borderRadius: 18, backgroundColor: colors.successSoft }} />
            {editing ? (
              <TextInput
                testID="edit-message"
                value={draftMsg}
                onChangeText={setDraftMsg}
                placeholder="Message likhiye"
                placeholderTextColor={colors.text3}
                multiline
                style={{ position: 'absolute', left: f.x(38), top: f.y(522), width: f.x(300), height: 44 * f.ky, padding: 0, fontSize: 16, fontFamily: WEIGHT[600], color: colors.text, textAlignVertical: 'top' }}
              />
            ) : (
              <DText f={f} x={38} y={542} size={16} weight={600} color={colors.text} testID="message-text" lines={1}>
                {c.message}
              </DText>
            )}
            <DIcon f={f} x={282} y={557} scale={0.5833} name="check" color={colors.text3} sw={2.4} />
            <DText f={f} x={352} y={568} size={11.5} weight={600} color={colors.text3} align="right" w={80}>
              {time}
            </DText>
          </>
        ) : null}

        <DText f={f} x={24} y={630} size={26} weight={800} color={colors.text} lh={32} testID="question">
          {c.question}
        </DText>
        <DIcon f={f} x={22} y={644} scale={0.75} name="mic" color={colors.accent} sw={2} />
        <DText f={f} x={46} y={658} size={13.5} weight={600} color={colors.text2}>
          Ya bas “haan” ya “nahi” boliye
        </DText>

        <Button
          testID="btn-edit"
          label={editing ? 'Theek' : 'Edit'}
          icon={editing ? 'check' : 'edit'}
          variant="secondary"
          onPress={editing ? saveEdit : startEdit}
          style={{ position: 'absolute', left: f.x(20), top: f.y(682), width: f.x(110) }}
        />
        <Button
          testID="btn-send"
          label={busy ? 'Khol raha hoon…' : c.sendLabel}
          icon={c.sendIcon}
          onPress={editing ? saveEdit : send}
          style={{ position: 'absolute', left: f.x(140), top: f.y(682), width: f.x(230) }}
        />
        <Pressable testID="btn-cancel" accessibilityRole="button" accessibilityLabel="Cancel" onPress={cancel} hitSlop={12} style={{ position: 'absolute', left: f.x(95), width: f.x(200), top: f.y(750), height: 32 * f.ky }} />
        <DText f={f} x={195} y={770} size={15} weight={700} color={colors.text2} align="center" w={200}>
          Cancel
        </DText>
      </View>
    </ScreenBackground>
  );
}
