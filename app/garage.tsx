import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Float, PopIn, Ship } from '@/src/components/ui/Art';
import { Button } from '@/src/components/ui/Button';
import { Feedback, type Tone } from '@/src/components/ui/Feedback';
import { CrystalCounter } from '@/src/components/ui/GameHud';
import { Gloss } from '@/src/components/ui/Gloss';
import { Icon } from '@/src/components/ui/Icon';
import { Screen } from '@/src/components/ui/Screen';
import { Title3D } from '@/src/components/ui/Title3D';
import { TopBar } from '@/src/components/ui/TopBar';
import { playSound } from '@/src/sound/sounds';
import type { SkinId } from '@/src/storage/progress';
import { useGameStore, useSkin, useStudent } from '@/src/store/gameStore';
import { fonts } from '@/src/theme/typography';
import { useRoom } from '@/src/components/ui/useRoom';

const SKINS: { id: SkinId; name: string; price: number }[] = [
  { id: 'classic', name: 'الشجاع', price: 0 },
  { id: 'comet', name: 'المذنّب', price: 120 },
  { id: 'galaxy', name: 'المجرّة', price: 250 },
  { id: 'gold', name: 'الذهبي', price: 450 },
];

/** Ship workshop: crystals earned by correct answers buy new looks (looks only – never answers or hints) */
export default function Garage() {
  const router = useRouter();
  const { short } = useRoom();
  const student = useStudent();
  const mine = useSkin();
  const wearSkin = useGameStore((s) => s.wearSkin);
  const [sel, setSel] = useState<SkinId>(mine);
  const [msg, setMsg] = useState<{ text: string; tone: Tone }>({ text: 'كل إجابة صحيحة تعطيك كريستالات. اجمعها وغيّر شكل سفينتك!', tone: 'info' });
  if (!student) return null;

  const skin = SKINS.find((s) => s.id === sel)!;
  const owns = (id: SkinId) => id === 'classic' || !!student.skins?.includes(id);
  const have = student.crystals ?? 0;
  const missing = skin.price - have;

  const act = () => {
    const bought = !owns(sel);
    if (wearSkin(sel, skin.price)) {
      playSound(bought ? 'unlock' : 'pick');
      setMsg({ text: bought ? `مبروك! سفينة «${skin.name}» أصبحت لك` : `سفينتك الآن «${skin.name}»`, tone: 'success' });
    }
  };

  return (
    <Screen
      scroll
      bg="engine"
      header={<TopBar title="ورشة السفن" onBack={() => (router.canGoBack() ? router.back() : router.replace('/map'))} left={<CrystalCounter big />} />}
      footer={
        sel === mine ? (
          <Button title="هذه سفينتك" icon="✅" variant="secondary" disabled />
        ) : owns(sel) ? (
          <Button title="اختر هذه السفينة" icon="🚀" variant="success" onPress={act} />
        ) : missing > 0 ? (
          <Button title={`تحتاج ${missing} كريستالة أخرى`} icon="🔒" variant="secondary" disabled />
        ) : (
          <Button title={`افتحها بـ ${skin.price} كريستالة`} icon="🔓" onPress={act} right={<Icon name="crystal" size={36} />} />
        )
      }
    >
      <View style={[styles.stage, short && { height: 205 }]}>
        <View style={styles.pad} />
        <View style={styles.padTop} />
        <PopIn key={sel} from={0.6}>
          <Float by={14} ms={1300}>
            <Ship size={short ? 140 : 210} skin={sel} />
          </Float>
        </PopIn>
      </View>
      <View style={{ alignItems: 'center', marginBottom: 6 }}>
        <Title3D text={skin.name} size={36} color="#FFE66B" edge="#FF7A00" outline="#4A1200" />
      </View>
      <View style={styles.row}>
        {SKINS.map((s) => (
          <Pressable
            key={s.id}
            style={{ flex: 1 }}
            accessibilityRole="button"
            accessibilityLabel={`سفينة ${s.name}`}
            onPress={() => {
              playSound('tap');
              setSel(s.id);
            }}
          >
            {({ pressed }) => (
              <Gloss tone={sel === s.id ? 'sun' : 'slate'} radius={20} depth={6} pressed={pressed} faceStyle={styles.card}>
                <Ship size={56} skin={s.id} />
                {owns(s.id) ? (
                  <Icon name="check" size={26} />
                ) : (
                  <View style={styles.price}>
                    <Text style={[styles.priceText, sel === s.id && { color: '#5A2A00' }]}>{s.price}</Text>
                    <Icon name="crystal" size={24} />
                  </View>
                )}
              </Gloss>
            )}
          </Pressable>
        ))}
      </View>
      <View style={{ marginTop: 14 }}>
        <Feedback message={msg.text} tone={msg.tone} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { height: 300, alignItems: 'center', justifyContent: 'center' },
  pad: { position: 'absolute', bottom: 0, width: 260, height: 64, borderRadius: 130, backgroundColor: '#2F3780', borderWidth: 3, borderColor: '#8E9BEB' },
  padTop: { position: 'absolute', bottom: 18, width: 196, height: 40, borderRadius: 100, backgroundColor: 'rgba(79,216,255,0.55)', borderWidth: 3, borderColor: '#BDF6FF' },
  row: { flexDirection: 'row-reverse', gap: 8 },
  card: { paddingVertical: 6, gap: 2, minHeight: 112 },
  price: { flexDirection: 'row', alignItems: 'center', gap: 1 },
  priceText: { fontFamily: fonts.black, color: '#FFFFFF', fontSize: 17, lineHeight: 26 },
});
