// L'effet au toucher, partout le même : le bouton s'enfonce, une onde claire part du centre, puis il rebondit.
import { useRef, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, type AccessibilityRole, type AccessibilityState, type Insets, type StyleProp, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';

const NATIVE = Platform.OS !== 'web';
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Press({
  onPress,
  label,
  role = 'button',
  state,
  disabled,
  hitSlop,
  style,
  sink = 0.93,
  wave = true,
  children,
}: {
  onPress: () => void;
  label: string;
  role?: AccessibilityRole;
  state?: AccessibilityState;
  disabled?: boolean;
  hitSlop?: number | Insets;
  style?: StyleProp<ViewStyle>;
  /** Échelle une fois enfoncé. */
  sink?: number;
  /** Onde claire qui part du centre (à couper sur les surfaces sans `overflow: hidden`). */
  wave?: boolean;
  children?: ReactNode;
}) {
  const held = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;

  const down = () => {
    if (NATIVE) Haptics.selectionAsync().catch(() => {});
    Animated.spring(held, { toValue: 1, speed: 60, bounciness: 0, useNativeDriver: NATIVE }).start();
    ring.setValue(0);
    Animated.timing(ring, { toValue: 1, duration: 520, useNativeDriver: NATIVE }).start();
  };
  const up = () => {
    Animated.spring(held, { toValue: 0, friction: 3.2, tension: 210, useNativeDriver: NATIVE }).start();
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={down}
      onPressOut={up}
      disabled={disabled}
      hitSlop={hitSlop}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ ...state, disabled: !!disabled }}
      style={[style, disabled && { opacity: 0.35 }, { transform: [{ scale: held.interpolate({ inputRange: [0, 1], outputRange: [1, sink] }) }] }]}
    >
      {children}
      {wave ? (
        <>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.16)', opacity: held }]} />
          <Animated.View
            pointerEvents="none"
            style={[
              st.ring,
              {
                opacity: ring.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.34, 0] }),
                transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.2, 4.2] }) }],
              },
            ]}
          />
        </>
      ) : null}
    </AnimatedPressable>
  );
}

const st = StyleSheet.create({
  ring: { position: 'absolute', alignSelf: 'center', width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.5)' },
});
