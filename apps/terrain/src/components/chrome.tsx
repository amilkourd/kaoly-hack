// Le châssis de R6 : fond noir qui remonte vers le gris, trois gros chiffres mono, barre d'onglets en verre.
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { LucideIcon } from 'lucide-react-native';
import { C, F, R, S } from '@/lib/theme';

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
          Animated.timing(scale, { toValue: 1.32, duration: 170, useNativeDriver: true }),
          Animated.spring(scale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(glow, { toValue: 1, duration: 170, useNativeDriver: true }),
          Animated.timing(glow, { toValue: 0, duration: 900, useNativeDriver: true }),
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

/** R6 : pilule de verre à trois onglets, bouton rond à côté. */
export function TabBar({ tabs, action, bottom }: { tabs: Tab[]; action: { icon: LucideIcon; label: string; onPress: () => void }; bottom: number }) {
  const ActionIcon = action.icon;
  return (
    <View style={[st.barRow, { bottom }]} pointerEvents="box-none">
      <View style={st.bar}>
        {tabs.map((t) => {
          const Icon = t.icon;
          const color = t.active ? C.accent : C.tabIdle;
          return (
            <Pressable
              key={t.key}
              onPress={t.onPress}
              disabled={t.disabled}
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              accessibilityState={{ selected: !!t.active, disabled: !!t.disabled }}
              style={({ pressed }) => [st.tab, t.active && st.tabActive, pressed && { backgroundColor: C.barActive }, t.disabled && { opacity: 0.4 }]}
            >
              <Icon size={23} strokeWidth={1.7} color={color} />
              <Text style={[st.tabLabel, { color }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        onPress={action.onPress}
        accessibilityRole="button"
        accessibilityLabel={action.label}
        style={({ pressed }) => [st.round, pressed && { backgroundColor: C.glassPressed }]}
      >
        <ActionIcon size={25} strokeWidth={1.7} color={C.number} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  counters: { flexDirection: 'row', justifyContent: 'center', gap: 30 },
  counter: { alignItems: 'center', width: 88 },
  number: { fontFamily: F.mono, fontSize: 32, lineHeight: 38, color: C.number, letterSpacing: 1, textAlign: 'center' },
  numberGlow: { position: 'absolute', left: 0, right: 0, top: 0, color: C.accent },
  label: { fontSize: 13, color: C.label, marginTop: 2 },
  barRow: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14 },
  bar: {
    flexDirection: 'row',
    height: S.bar,
    borderRadius: R.bar,
    padding: 5,
    gap: 2,
    backgroundColor: C.bar,
    borderWidth: 1,
    borderColor: C.glassLine,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  tab: { width: 82, height: S.bar - 12, borderRadius: R.bar - 6, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabActive: { backgroundColor: C.barActive },
  tabLabel: { fontSize: 12, fontWeight: '500' },
  round: {
    width: S.bar,
    height: S.bar,
    borderRadius: S.bar / 2,
    backgroundColor: C.bar,
    borderWidth: 1,
    borderColor: C.glassLine,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
});
