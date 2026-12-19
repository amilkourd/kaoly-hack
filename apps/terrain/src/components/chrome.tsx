// Le châssis de R6 : fond noir qui remonte vers le gris, trois gros chiffres mono, barre d'onglets en verre.
import { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { LucideIcon } from 'lucide-react-native';
import { C, F, R, S } from '@/lib/theme';
import { Frost } from './card';
import { Press } from './press';

const NATIVE = Platform.OS !== 'web';

/** R6 : #020202 sur la moitié haute, puis montée douce vers #333 en bas. */
export function Backdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="frost-bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.bg} />
            <Stop offset="0.42" stopColor={C.bg} />
            <Stop offset="1" stopColor={C.bgGlow} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#frost-bg)" />
      </Svg>
    </View>
  );
}

function Counter({ value, label }: { value: number | null; label: string }) {
  const scale = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const prev = useRef<number | null>(value);
  useEffect(() => {
    const before = prev.current;
    prev.current = value;
    // Le chiffre « saute » seulement quand la vraie valeur relue en base a monté.
    if (value !== null && before !== null && value > before) {
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.4, duration: 170, useNativeDriver: true }),
          Animated.spring(scale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(glow, { toValue: 1, duration: 170, useNativeDriver: true }),
          Animated.timing(glow, { toValue: 0, duration: 1400, useNativeDriver: true }),
        ]),
      ]).start();
    }
  }, [value, scale, glow]);
  const text = value === null ? '--' : String(value).padStart(2, '0');
  return (
    <View style={st.counter} accessible accessibilityLabel={`${value ?? 'loading'} ${label}`}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Text style={[st.number, value === null && { color: C.hint }]}>{text}</Text>
        <Animated.Text style={[st.number, st.numberGlow, { opacity: glow }]}>{text}</Animated.Text>
      </Animated.View>
      <Text style={st.label}>{label}</Text>
    </View>
  );
}

/** R6 : trois gros chiffres mono, un mot dessous. */
export function Counters({ items }: { items: { value: number | null; label: string }[] }) {
  return (
    <View style={st.counters}>
      {items.map((it) => (
        <Counter key={it.label} value={it.value} label={it.label} />
      ))}
    </View>
  );
}

export type Tab = { key: string; label: string; icon: LucideIcon; active?: boolean; disabled?: boolean; onPress: () => void };

/** R6 : pilule de verre à trois onglets, bouton rond à côté. Icônes seules, aucun texte. La pastille active glisse d'un onglet à l'autre. */
export function TabBar({ tabs, action, bottom }: { tabs: Tab[]; action: { icon: LucideIcon; label: string; onPress: () => void }; bottom: number }) {
  const ActionIcon = action.icon;
  const at = tabs.findIndex((t) => t.active);
  const slide = useRef(new Animated.Value(Math.max(0, at))).current;
  const shown = useRef(new Animated.Value(at < 0 ? 0 : 1)).current;
  useEffect(() => {
    if (at >= 0) Animated.spring(slide, { toValue: at, friction: 7, tension: 110, useNativeDriver: NATIVE }).start();
    Animated.timing(shown, { toValue: at < 0 ? 0 : 1, duration: 160, useNativeDriver: NATIVE }).start();
  }, [at, slide, shown]);
  return (
    <View style={[st.barRow, { bottom }]} pointerEvents="box-none">
      <View style={st.lift}>
        <View style={st.bar}>
          <Frost dark veil={C.bar} />
          <Animated.View
            pointerEvents="none"
            style={[st.tab, st.tabActive, { position: 'absolute', left: 4, top: 4, opacity: shown, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, S.tab] }) }] }]}
          />
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <Press key={t.key} onPress={t.onPress} disabled={t.disabled} role="tab" label={t.label} state={{ selected: !!t.active }} style={st.tab} sink={0.8} wave={false}>
                <Icon size={26} strokeWidth={1.7} color={t.active ? C.accent : C.tabIdle} />
              </Press>
            );
          })}
        </View>
      </View>
      <View style={[st.lift, { borderRadius: S.bar / 2 }]}>
        <Press onPress={action.onPress} label={action.label} style={st.round} sink={0.86}>
          <Frost dark veil={C.bar} />
          <View>
            <ActionIcon size={26} strokeWidth={1.7} color={C.tabIdle} />
          </View>
        </Press>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  // R6 : trois colonnes espacées de 105 pt, chiffre ≈ 29 pt, mot ≈ 11 pt.
  counters: { flexDirection: 'row', justifyContent: 'center' },
  counter: { alignItems: 'center', width: 105 },
  number: { fontFamily: F.mono, fontSize: 29, lineHeight: 34, color: C.number, letterSpacing: 0.5, textAlign: 'center' },
  numberGlow: { position: 'absolute', left: 0, right: 0, top: 0, color: C.accent },
  label: { fontFamily: F.text, fontSize: 11.5, lineHeight: 14, color: C.label, marginTop: 6 },
  // R6 : pilule 255 × 64, bouton rond 64, 25 pt entre les deux.
  barRow: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 25 },
  lift: {
    borderRadius: R.bar,
    backgroundColor: 'rgba(0,0,0,0.2)',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  bar: { flexDirection: 'row', height: S.bar, borderRadius: R.bar, overflow: 'hidden', padding: 4, borderWidth: 1, borderColor: C.glassLine },
  tab: { width: S.tab, height: S.bar - 10, borderRadius: (S.bar - 10) / 2, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: C.barActive },
  round: { width: S.bar, height: S.bar, borderRadius: S.bar / 2, overflow: 'hidden', borderWidth: 1, borderColor: C.glassLine, alignItems: 'center', justifyContent: 'center' },
});
