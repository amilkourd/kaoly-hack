// Petites briques visuelles reprises de R4 / R6 (design/references/terrain_*.jpg).
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { C, F, R } from '@/lib/theme';

export const ICON = { size: 17, strokeWidth: 1.6 };

/** R6 : trois compteurs mono, libellé gris dessous. */
export function Counters({ items }: { items: { value: number | null; label: string }[] }) {
  return (
    <View style={s.counters}>
      {items.map((it) => (
        <View key={it.label} style={s.counter}>
          <Text style={s.counterValue}>{it.value === null ? '··' : String(it.value).padStart(2, '0')}</Text>
          <Text style={s.counterLabel}>{it.label}</Text>
        </View>
      ))}
    </View>
  );
}

/** R4 : contrôle segmenté pilule, segment actif = pilule noire pleine. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: T; label?: string; icon?: LucideIcon; a11y?: string }[];
  value: T;
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[s.segmented, style]}>
      {options.map((o) => {
        const active = o.value === value;
        const Icon = o.icon;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityLabel={o.a11y ?? o.label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[s.segment, active && s.segmentActive, !o.label && { paddingHorizontal: 22 }]}
          >
            {Icon ? <Icon size={ICON.size} strokeWidth={ICON.strokeWidth} color={active ? C.white : C.inkSoft} /> : null}
            {o.label ? <Text style={[s.segmentText, active && { color: C.white }]}>{o.label}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Puce pilule à icône fine (R4 « 26 ski runs »). */
export function Chip({ icon: Icon, children, tone = 'plain', style }: { icon?: LucideIcon; children: ReactNode; tone?: 'plain' | 'accent' | 'alert'; style?: StyleProp<ViewStyle> }) {
  const color = tone === 'accent' ? C.accent : tone === 'alert' ? C.alert : C.inkSoft;
  return (
    <View style={[s.chip, tone === 'accent' && { backgroundColor: C.accentSoft }, style]}>
      {Icon ? <Icon size={15} strokeWidth={ICON.strokeWidth} color={color} /> : null}
      <Text style={[s.chipText, tone !== 'plain' && { color }]} numberOfLines={2}>
        {children}
      </Text>
    </View>
  );
}

export const s = StyleSheet.create({
  counters: { flexDirection: 'row', justifyContent: 'center', gap: 34, paddingVertical: 6 },
  counter: { alignItems: 'center', minWidth: 64 },
  counterValue: { fontFamily: F.mono, fontSize: 26, color: C.ink, letterSpacing: 0.5 },
  counterLabel: { fontSize: 11, color: C.inkSoft, marginTop: 3 },
  segmented: { flexDirection: 'row', backgroundColor: C.inner, borderRadius: R.pill, padding: 3, alignSelf: 'center' },
  segment: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 34, borderRadius: R.pill },
  segmentActive: { backgroundColor: C.ink },
  segmentText: { fontSize: 14, fontWeight: '500', color: C.inkSoft },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: C.inner,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: '100%',
  },
  chipText: { fontSize: 13, color: C.ink, flexShrink: 1 },
});
