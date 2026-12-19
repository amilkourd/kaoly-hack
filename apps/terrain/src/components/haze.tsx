// Le bas de la carte de R6 : l'image reste nette en haut et devient un verre dépoli en bas, sans marche visible.
// Un seul flou, découpé par un masque en dégradé.
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { StyleSheet, type ViewProps } from 'react-native';
import MaskedViewNative from '@react-native-masked-view/masked-view';
import { BlurView } from 'expo-blur';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

// Les types du module ne suivent pas encore React 19.
const MaskedView = MaskedViewNative as unknown as ComponentType<ViewProps & { maskElement: ReactElement; children?: ReactNode }>;

export function Haze({ from = 0.28, full = 0.6, intensity = 44 }: { from?: number; full?: number; intensity?: number }) {
  return (
    <MaskedView
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      maskElement={
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="frost-haze" x1="0" y1="0" x2="0" y2="1">
              <Stop offset={from} stopColor="#000" stopOpacity={0} />
              <Stop offset={full} stopColor="#000" stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#frost-haze)" />
        </Svg>
      }
    >
      <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />
    </MaskedView>
  );
}
