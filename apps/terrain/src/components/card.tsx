// La carte de R6 : très arrondie, une image, une phrase en gros, une citation à filet, de gros boutons en verre.
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Image, PanResponder, Platform, StyleSheet, Text, useWindowDimensions, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { BlurView } from 'expo-blur';
import { useVideoPlayer, VideoView } from 'expo-video';
import type { LucideIcon } from 'lucide-react-native';
import { C, F, R, S } from '@/lib/theme';
import { Haze } from './haze';
import { Press } from './press';

const WALL = require('../../assets/glacier-wall.jpg');
// Sur le web, le flou d'arrière-plan déborde des coins arrondis du parent : il reprend son rayon.
const WEB_ROUND = Platform.OS === 'web' ? ({ borderRadius: 'inherit' } as unknown as ViewStyle) : null;
const WALL_RATIO = 2000 / 1270;

/** Verre dépoli de R6 : vrai flou de ce qui est derrière, voile, liseré. `dark` = pastille « Meeting ». */
export function Frost({ dark, veil }: { dark?: boolean; veil?: string }) {
  return (
    <>
      <BlurView intensity={dark ? 42 : 30} tint={dark ? 'dark' : 'light'} style={[StyleSheet.absoluteFill, WEB_ROUND]} />
      <View style={[StyleSheet.absoluteFill, WEB_ROUND, { backgroundColor: veil ?? (dark ? C.glassDark : C.glass) }]} />
    </>
  );
}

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
      // La carte garde le geste une fois qu'elle l'a pris (sinon le bouton sous le doigt le reprend).
      onPanResponderTerminationRequest: () => false,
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
      <View style={[st.stack, { left: 43, right: 43, bottom: -28, backgroundColor: C.stack2 }]} />
      <View style={[st.stack, { left: 26, right: 26, bottom: -14, backgroundColor: C.stack1 }]} />
      <Animated.View {...pan.panHandlers} style={[st.shadow, { transform: [{ translateX: x }, { translateY: y }, { rotate }, { scale: enter }] }]}>
        <View style={st.card}>{children}</View>
      </Animated.View>
    </View>
  );
}

/** Le bas de la carte de R6 : l'image se floute puis se fond dans le sombre. */
export function Scrim({ strong, clear }: { strong?: boolean; clear?: boolean }) {
  const id = strong ? 'frost-scrim-strong' : clear ? 'frost-scrim-clear' : 'frost-scrim';
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {clear ? null : strong ? <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} /> : <Haze />}
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.scrim} stopOpacity={strong ? 0.45 : clear ? 0 : 0.06} />
            <Stop offset="0.3" stopColor={C.scrim} stopOpacity={strong ? 0.5 : 0} />
            <Stop offset="0.55" stopColor={C.scrim} stopOpacity={strong ? 0.6 : clear ? 0.2 : 0.3} />
            <Stop offset="0.8" stopColor={C.scrim} stopOpacity={strong ? 0.7 : clear ? 0.45 : 0.52} />
            <Stop offset="1" stopColor={C.scrim} stopOpacity={strong ? 0.76 : 0.64} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Image de marque Frost (le glacier). Repli de la grande carte tant qu'il n'y a ni caméra ni vidéo. */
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

/** Photo du type de machine du job (illustration générée), tant qu'il n'y a ni caméra ni vidéo. */
export function MachineArt({ source }: { source: ImageSourcePropType }) {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: C.card }]} pointerEvents="none">
      <Image source={source} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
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
      {/* largeur / hauteur explicites : sur le web, la balise vidéo garde sinon sa taille d'origine */}
      <VideoView player={player} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} contentFit="cover" nativeControls={false} allowsVideoFrameAnalysis={false} />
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
    <Press onPress={onPress} disabled={disabled} label={label} style={[st.glass, wide ? { flex: 1 } : { width: width ?? S.buttonSmall }]}>
      <Frost veil={tone === 'accent' ? C.accent : C.glass} />
      {/* Dans une vue : sur le web, une icône nue passerait sous le verre. */}
      <View>{children ?? (Icon ? <Icon size={26} strokeWidth={2} color={C.text} /> : null)}</View>
    </Press>
  );
}

/** R6 « Meeting » : petite pastille de verre sombre posée sur l'image, un mot dedans. */
export function Pill({ icon: Icon, text, mono, dot }: { icon?: LucideIcon; text?: string; mono?: boolean; dot?: string }) {
  return (
    <View style={[st.pill, !text && { width: 34, paddingHorizontal: 0, justifyContent: 'center' }]}>
      <Frost dark />
      {dot ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: dot }} /> : null}
      {Icon ? (
        <View>
          <Icon size={15} strokeWidth={2} color={C.pillText} />
        </View>
      ) : null}
      {text ? <Text style={[st.pillText, mono && { fontFamily: F.monoRegular }]}>{text}</Text> : null}
    </View>
  );
}

export function RoundGlass({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} hitSlop={14} label={label} style={st.roundGlass} sink={0.86}>
      <Frost dark />
      <View>
        <Icon size={16} strokeWidth={2} color={C.pillText} />
      </View>
    </Press>
  );
}

/** Le texte de la carte de R6 : « AUG 10: » sur sa ligne, la phrase à la suite dans le même corps, puis la citation à filet. */
export function CardText({ eyebrow, title, quote, quoteLines = 2 }: { eyebrow?: string | null; title: string; quote?: string | null; quoteLines?: number }) {
  return (
    <View>
      <Text style={st.title} numberOfLines={4}>
        {eyebrow ? `${eyebrow.toUpperCase()}:\n` : ''}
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

// R6 : pastille à 23 pt du haut et 20 pt du bord, texte et boutons à 23 pt des bords, 19 pt du bas, 34 pt entre citation et boutons.
export const cardStyles = StyleSheet.create({
  top: { position: 'absolute', top: 23, left: 20, right: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bottom: { position: 'absolute', left: S.inset, right: S.inset, bottom: 19 },
  buttons: { flexDirection: 'row', gap: 12, marginTop: 34 },
});

const st = StyleSheet.create({
  stack: { position: 'absolute', height: 80, borderRadius: R.card },
  shadow: {
    flex: 1,
    borderRadius: R.card,
    backgroundColor: C.card,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 20 },
  },
  card: { flex: 1, borderRadius: R.card, overflow: 'hidden', backgroundColor: C.card },
  glass: {
    height: S.button,
    borderRadius: R.button,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.glassLine,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  pill: {
    height: 34,
    borderRadius: 17,
    overflow: 'hidden',
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: C.glassLine,
  },
  pillText: { fontFamily: F.medium, color: C.pillText, fontSize: 13.5 },
  roundGlass: {
    width: 34,
    height: 34,
    borderRadius: 17,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.glassLine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // R6 : phrase ≈ 22 pt en graisse moyenne, interligne 27 ; citation plus petite et grise, filet à gauche.
  title: { fontFamily: F.medium, color: C.text, fontSize: 22, lineHeight: 27.5, letterSpacing: -0.1 },
  quote: { borderLeftWidth: 2, borderLeftColor: 'rgba(255,255,255,0.38)', paddingLeft: 12, marginTop: 13 },
  quoteText: { fontFamily: F.text, color: C.quote, fontSize: 14, lineHeight: 20 },
});
