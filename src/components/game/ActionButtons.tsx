/**
 * ActionButtons.tsx — right-side tactile action buttons:
 *  Slap (punch), Headbutt Dash, Grab/Throw item.
 *
 * Pressable-based buttons with a pressed scale-down animation (react-native-
 * reanimated) and haptics. Icons are inline SVG glyphs.
 */

import React from 'react';
import { StyleSheet, View, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

interface ActionButtonProps {
  label: string;
  icon: React.ReactNode;
  color: string;
  onPress: () => void;
  disabled?: boolean;
  size?: number;
}

function ActionButton({
  label,
  icon,
  color,
  onPress,
  disabled = false,
  size = 72,
}: ActionButtonProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.08 }],
    opacity: disabled ? 0.45 : 1,
  }));

  const handlePressIn = () => {
    if (disabled) return;
    pressed.value = withSpring(1);
  };

  const handlePressOut = () => {
    pressed.value = withSpring(0);
  };

  const handlePress = () => {
    if (disabled) return;
    pressed.value = withSpring(0);
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } catch {
      // Haptics unavailable (e.g. simulator) — ignore.
    }
    onPress();
  };

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Pressable
        accessible
        accessibilityLabel={label}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        disabled={disabled}
      >
        <Animated.View
          style={[
            styles.btn,
            { backgroundColor: color },
            animatedStyle,
            disabled && { opacity: 0.45 },
          ]}
        >
          {icon}
        </Animated.View>
      </Pressable>
      <View style={styles.label}>
        <Animated.Text
          style={[
            styles.labelText,
            { color: disabled ? 'rgba(255,255,255,0.55)' : '#FFFFFF' },
          ]}
        >
          {label}
        </Animated.Text>
      </View>
    </View>
  );
}

/* Small SVG glyphs */
const SlapIcon = (props: { color: string }) => (
  <Svg width={32} height={32}>
    <Circle cx={16} cy={16} r={14} fill="none" stroke={props.color} strokeWidth={3} strokeLinecap="round" />
    <Path
      d="M10 16 L22 16 M16 10 L16 22"
      stroke={props.color}
      strokeWidth={3}
      strokeLinecap="round"
    />
  </Svg>
);

const DashIcon = (props: { color: string }) => (
  <Svg width={32} height={32}>
    <Circle cx={16} cy={16} r={14} fill="none" stroke={props.color} strokeWidth={3} strokeLinecap="round" />
    <Path d="M10 12 L16 16 L22 12" stroke={props.color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M14 20 L16 24 L18 20" stroke={props.color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const GrabIcon = (props: { color: string }) => (
  <Svg width={32} height={32}>
    <Circle cx={16} cy={16} r={14} fill="none" stroke={props.color} strokeWidth={3} strokeLinecap="round" />
    <Path d="M11 11 L16 16 L21 11 M11 21 L16 16 L21 21" stroke={props.color} strokeWidth={3} strokeLinecap="round" />
  </Svg>
);

interface ActionButtonsProps {
  onSlap: () => void;
  onDash: () => void;
  onGrab: () => void;
  disabled?: boolean;
}

export function ActionButtons({ onSlap, onDash, onGrab, disabled }: ActionButtonsProps) {
  return (
    <View style={styles.row}>
      <ActionButton label="Slap" icon={<SlapIcon color="#FFFFFF" />} color="#EF4444" onPress={onSlap} disabled={disabled} />
      <ActionButton label="Dash" icon={<DashIcon color="#FFFFFF" />} color="#10B981" onPress={onDash} disabled={disabled} />
      <ActionButton label="Grab" icon={<GrabIcon color="#FFFFFF" />} color="#F59E0B" onPress={onGrab} disabled={disabled} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
    paddingBottom: 12,
  },
  wrap: {
    alignItems: 'center',
  },
  btn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  label: {
    marginTop: 6,
  },
  labelText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
});
