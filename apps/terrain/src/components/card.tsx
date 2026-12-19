// La carte de R6 : très arrondie, une image, une phrase en gros, une citation à filet, de gros boutons en verre.
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Image, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useVideoPlayer, VideoView } from 'expo-video';
import type { LucideIcon } from 'lucide-react-native';
import { C, F, R, S } from '@/lib/theme';

const WALL = require('../../assets/glacier-wall.jpg');
const WALL_RATIO = 2000 / 1270;

/** Carte qu'on balaie (R6). `fly` : la carte part vraiment (changement de job) ; sinon elle revient après l'action. */
export function SwipeCard({
  children,
  cardKey,
  onLeft,
  onRight,
  onDown,
  fly,
  locked,
  style,
}: {
  children: ReactNode;
  cardKey: string;
  onLeft?: () => void;
  onRight?: () => void;
  onDown?: () => void;
  fly?: boolean;
  locked?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { width } = useWindowDimensions();
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const enter = useRef(new Animated.Value(1)).current;
  const live = useRef({ onLeft, onRight, onDown, fly, locked, width });
  live.current = { onLeft, onRight, onDown, fly, locked, width };

  useEffect(() => {
    enter.setValue(0.93);
    Animated.spring(enter, { toValue: 1, friction: 7, tension: 90, useNativeDriver: true }).start();
  }, [cardKey, enter]);

  const pan = useMemo(() => {
    const back = () => {
      Animated.spring(x, { toValue: 0, friction: 6, useNativeDriver: true }).start();
      Animated.spring(y, { toValue: 0, friction: 6, useNativeDriver: true }).start();
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => {
        if (live.current.locked) return false;
        const horizontal = Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3;
        const down = !!live.current.onDown && g.dy > 14 && g.dy > Math.abs(g.dx) * 1.6;
        return horizontal || down;
      },
      onPanResponderMove: (_, g) => {
        if (Math.abs(g.dx) >= Math.abs(g.dy)) {
          x.setValue(g.dx);
          y.setValue(0);
        } else {
          x.setValue(0);
          y.setValue(Math.max(0, g.dy) * 0.45);
        }
      },
      onPanResponderRelease: (_, g) => {
        const l = live.current;
        if (l.onDown && g.dy > 70 && g.dy > Math.abs(g.dx)) {
          l.onDown();
          return back();
        }
        const dir = g.dx > 92 || (g.vx > 0.8 && g.dx > 30) ? 1 : g.dx < -92 || (g.vx < -0.8 && g.dx < -30) ? -1 : 0;
        const act = dir === 1 ? l.onRight : dir === -1 ? l.onLeft : undefined;
        if (!act) return back();
        if (!l.fly) {
          act();
          return back();
        }
        Animated.timing(x, { toValue: dir * l.width * 1.15, duration: 170, useNativeDriver: true }).start(() => {
          act();
          x.setValue(0);
        });
      },
      onPanResponderTerminate: back,
    });
  }, [x, y]);

  const rotate = x.interpolate({ inputRange: [-320, 0, 320], outputRange: ['-7deg', '0deg', '7deg'] });
  return (
    <View style={[{ flex: 1 }, style]}>
      {/* R6 : deux cartes empilées dessous */}
      <View style={[st.stack, { left: 34, right: 34, bottom: -22, backgroundColor: C.stack2 }]} />
      <View style={[st.stack, { left: 17, right: 17, bottom: -11, backgroundColor: C.stack1 }]} />
      <Animated.View {...pan.panHandlers} style={[st.shadow, { transform: [{ translateX: x }, { translateY: y }, { rotate }, { scale: enter }] }]}>
        <View style={st.card}>{children}</View>
      </Animated.View>
    </View>
  );
}

/** Dégradé qui fond l'image dans le sombre, comme le bas de la carte de R6. */
export function Scrim({ strong }: { strong?: boolean }) {
  const id = strong ? 'frost-scrim-strong' : 'frost-scrim';
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.scrim} stopOpacity={strong ? 0.55 : 0.1} />
            <Stop offset="0.3" stopColor={C.scrim} stopOpacity={strong ? 0.62 : 0.02} />
            <Stop offset="0.56" stopColor={C.scrim} stopOpacity={strong ? 0.8 : 0.52} />
            <Stop offset="0.76" stopColor={C.scrim} stopOpacity={0.88} />
            <Stop offset="1" stopColor={C.scrim} stopOpacity={0.96} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Image de marque Frost (le glacier), recadrée différemment pour chaque job. */
export function GlacierArt({ seed, width, height }: { seed: number; width: number; height: number }) {
  // Le haut de la paroi de glace arrive vers le tiers haut de la carte ; le bas se fond dans le sombre.
  const h = height * 1.6;
  const w = h * WALL_RATIO;
  const spans = [0, 0.3, 0.14, 0.4, 0.22, 0.34, 0.07];
  const left = -Math.max(0, w - width) * spans[Math.abs(seed) % spans.length];
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#A9C7CF' }]} pointerEvents="none">
      <Image source={WALL} resizeMode="cover" style={{ position: 'absolute', width: w, height: h, left, top: -height * 0.585 }} />
    </View>
  );
}

/** Vidéo en fond de carte (clip qu'on vient de filmer, ou dernière vidéo de l'intervention). Muette. */
export function VideoArt({ uri, play }: { uri: string; play: boolean }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
  });
  useEffect(() => {
    if (play) player.play();
    else player.pause();
  }, [play, player]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
    </View>
  );
}

/** R6 : gros bouton de verre, icône seule. */
export function GlassButton({
  icon: Icon,
  label,
  onPress,
  wide,
  width,
  disabled,
  tone,
  children,
}: {
  icon?: LucideIcon;
  label: string;
  onPress: () => void;
  wide?: boolean;
  width?: number;
  disabled?: boolean;
  tone?: 'accent';
  children?: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        st.glass,
        wide ? { flex: 1 } : { width: width ?? 70 },
        tone === 'accent' && { backgroundColor: C.accent, borderColor: C.accent },
        pressed && { backgroundColor: tone === 'accent' ? C.accent : C.glassPressed, transform: [{ scale: 0.96 }] },
        disabled && { opacity: 0.35 },
      ]}
    >
      {children ?? (Icon ? <Icon size={26} strokeWidth={2} color={C.text} /> : null)}
    </Pressable>
  );
}

/** R6 « Meeting » / R4 pastille noire : petite pastille sombre posée sur l'image. */
export function Pill({ icon: Icon, text, mono }: { icon?: LucideIcon; text?: string; mono?: boolean }) {
  return (
    <View style={[st.pill, !text && { width: 40, paddingHorizontal: 0, justifyContent: 'center' }]}>
      {Icon ? <Icon size={17} strokeWidth={1.9} color={C.text} /> : null}
      {text ? <Text style={[st.pillText, mono && { fontFamily: F.mono, letterSpacing: 0.3 }]}>{text}</Text> : null}
    </View>
  );
}

export function RoundGlass({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [st.roundGlass, pressed && { backgroundColor: C.glassPressed }]}>
      <Icon size={19} strokeWidth={1.9} color={C.text} />
    </Pressable>
  );
}

/** La phrase en gros et la citation à filet de R6. */
export function CardText({ title, quote, quoteLines = 2 }: { title: string; quote?: string | null; quoteLines?: number }) {
  return (
    <View>
      <Text style={st.title} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.8}>
        {title}
      </Text>
      {quote ? (
        <View style={st.quote}>
          <Text style={st.quoteText} numberOfLines={quoteLines}>
            {quote}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Anneau de progression : `ratio` est la vraie part d'octets envoyés (ou une étape terminée). */
export function Ring({ ratio, size = 148, children }: { ratio: number; size?: number; children?: ReactNode }) {
  const stroke = 7;
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, ratio));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.16)" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={C.accent}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${len} ${len}`}
          strokeDashoffset={len * (1 - clamped)}
        />
      </Svg>
      {children}
    </View>
  );
}

export const cardStyles = StyleSheet.create({
  top: { position: 'absolute', top: 20, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bottom: { position: 'absolute', left: 24, right: 24, bottom: 22 },
  buttons: { flexDirection: 'row', gap: 12, marginTop: 24 },
});

const st = StyleSheet.create({
  stack: { position: 'absolute', height: 80, borderRadius: R.card },
  shadow: {
    flex: 1,
    borderRadius: R.card,
    shadowColor: '#000',
    shadowOpacity: 0.55,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 18 },
  },
  card: { flex: 1, borderRadius: R.card, overflow: 'hidden', backgroundColor: C.card },
  glass: {
    height: S.button,
    borderRadius: R.button,
    backgroundColor: C.glass,
    borderWidth: 1,
    borderColor: C.glassLine,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  pill: {
    height: 40,
    borderRadius: 20,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.glassDark,
    borderWidth: 1,
    borderColor: C.glassLine,
  },
  pillText: { color: C.text, fontSize: 16, fontWeight: '500' },
  roundGlass: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.glassDark,
    borderWidth: 1,
    borderColor: C.glassLine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: F.display, color: C.text, fontSize: 29, lineHeight: 34, letterSpacing: -0.4 },
  quote: { borderLeftWidth: 2, borderLeftColor: 'rgba(255,255,255,0.4)', paddingLeft: 12, marginTop: 14 },
  quoteText: { color: C.quote, fontSize: 16, lineHeight: 22 },
});
