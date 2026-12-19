// Version navigateur du flou progressif de la carte : backdrop-filter découpé par un masque CSS en dégradé.
import { StyleSheet, View, type ViewStyle } from 'react-native';

export function Haze({ from = 0.28, full = 0.6, intensity = 44 }: { from?: number; full?: number; intensity?: number }) {
  const mask = `linear-gradient(to bottom, transparent ${from * 100}%, black ${full * 100}%)`;
  const blur = `blur(${Math.round(intensity * 0.45)}px)`;
  const css = { backdropFilter: blur, WebkitBackdropFilter: blur, maskImage: mask, WebkitMaskImage: mask } as unknown as ViewStyle;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, css]} />;
}
