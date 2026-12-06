/**
 * VirtualThumbstick.tsx — left tactile thumbstick for movement.
 *
 * Uses the modern react-native-gesture-handler v3 API: `Gesture.Pan()` with a
 * `<GestureDetector>`. The gesture callbacks run on the JS thread via
 * `.runOnJS(true)`, so SharedValue updates never crash the native UI thread in
 * Expo Go (no legacy `PanGestureHandler` / `useAnimatedGestureHandler`).
 * Returns a normalized direction vector { x, y } in [-1, 1] plus a `touching`
 * flag. Renders a soft tactile base ring + knob that follows the finger within
 * a deadzone.
 */

import React, { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

interface VirtualThumbstickProps {
  /** Callback each frame with normalized direction {x, y} in [-1,1] and touching bool. */
  onChange: (input: { x: number; y: number; touching: boolean }) => void;
  /** Size of the stick base in logical pixels. */
  size?: number;
  /** Color theme. */
  color?: string;
}

export function VirtualThumbstick({
  onChange,
  size = 140,
  color = '#3B82F6',
}: VirtualThumbstickProps) {
  const radius = size / 2;
  const deadzone = 14; // px from center before registering movement
  const maxKnob = radius - 30; // how far knob can travel from center

  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const active = useSharedValue(false);

  // JS-thread update: clamp the knob, then report normalized input.
  const applyPoint = useCallback(
    (px: number, py: number) => {
      const nx = px - radius;
      const ny = py - radius;
      let d = Math.hypot(nx, ny);
      let dx = nx;
      let dy = ny;
      if (d > maxKnob) {
        const ratio = maxKnob / d;
        dx = nx * ratio;
        dy = ny * ratio;
        d = maxKnob;
      }
      // eslint-disable-next-line react-hooks/immutability
      panX.value = dx;
      // eslint-disable-next-line react-hooks/immutability
      panY.value = dy;
      // eslint-disable-next-line react-hooks/immutability
      active.value = true;

      const normX = d < deadzone ? 0 : dx / maxKnob;
      const normY = d < deadzone ? 0 : dy / maxKnob;
      onChange({ x: normX, y: normY, touching: true });
    },
    [onChange, radius, maxKnob, deadzone, panX, panY, active],
  );

  // Spring the knob home and clear input.
  const reset = useCallback(() => {
    // eslint-disable-next-line react-hooks/immutability
    panX.value = withSpring(0);
    // eslint-disable-next-line react-hooks/immutability
    panY.value = withSpring(0);
    // eslint-disable-next-line react-hooks/immutability
    active.value = false;
    onChange({ x: 0, y: 0, touching: false });
  }, [onChange, panX, panY, active]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        // Run callbacks on the JS thread — safest path in Expo Go.
        .runOnJS(true)
        .onBegin((e) => applyPoint(e.x, e.y))
        .onUpdate((e) => applyPoint(e.x, e.y))
        .onFinalize(() => reset()),
    [applyPoint, reset],
  );

  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: panX.value }, { translateY: panY.value }],
    opacity: active.value ? 1 : 0.55,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.container, { width: size, height: size }]}
        pointerEvents="box-none"
      >
        {/* Base ring */}
        <View style={[styles.base, { width: size, height: size, borderColor: color }]} />
        {/* Center deadzone dot */}
        <View style={[styles.center, { backgroundColor: color }]} />
        {/* Knob */}
        <Animated.View style={[styles.knob, { backgroundColor: color }, knobStyle]} />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  base: {
    position: 'absolute',
    borderWidth: 6,
    borderStyle: 'solid',
    borderRadius: 999,
    opacity: 0.5,
  },
  center: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    opacity: 0.35,
  },
  knob: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
});
