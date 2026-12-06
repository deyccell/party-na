/**
 * PawSlap.tsx — the bouncy plush "paw" projectile launched by the Slap button.
 *
 * Renders a cartoon paw with knockback spark particles. Animation progress is
 * driven by a reanimated shared value (UI thread), so no ref is read during
 * render. Spawn triggers haptics + screen shake.
 */

import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  SharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Defs, RadialGradient, Stop } from 'react-native-svg';

import { useScreenShake } from '@/hooks/useScreenShake';
import * as Haptics from 'expo-haptics';

interface PawSlapProps {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  /** How far the paw travels from origin (world units). */
  range?: number;
  /** Duration of the slap animation (ms). */
  duration?: number;
  /** Callback when the slap reaches its endpoint / expires. */
  onExpire?: () => void;
  /** Whether to trigger haptics + shake on spawn. */
  feedback?: boolean;
}

/** A single knockback spark particle. Owns its animated style via hooks. */
function Spark({
  i,
  endX,
  endY,
  progress,
  duration,
}: {
  i: number;
  endX: number;
  endY: number;
  progress: SharedValue<number>;
  duration: number;
}) {
  const a = (i / 6) * Math.PI * 2;
  const sparkStyle = useAnimatedStyle(() => {
    const t = progress.value;
    const sx2 = endX + Math.cos(a) * (20 + 40 * t);
    const sy2 = endY + Math.sin(a) * (20 + 40 * t);
    return {
      transform: [{ translateX: sx2 }, { translateY: sy2 }],
      opacity: withTiming(Math.max(0, 1 - t * 1.4), { duration: 180 }),
    };
  });
  return <Animated.View style={[styles.spark, sparkStyle]} />;
}

export function PawSlap({
  x,
  y,
  targetX,
  targetY,
  range = 140,
  duration = 420,
  onExpire,
  feedback = true,
}: PawSlapProps) {
  const { offset: shake, shake: triggerShake } = useScreenShake();

  // Direction from origin to target
  const dx = targetX - x;
  const dy = targetY - y;
  const dist = Math.hypot(dx, dy) || 1;
  const dirX = dx / dist;
  const dirY = dy / dist;

  // The paw travels toward target, capped at range
  const endX = x + dirX * Math.min(range, dist);
  const endY = y + dirY * Math.min(range, dist);

  // Animation progress shared value (UI thread animated).
  const progress = useSharedValue(0);

  useEffect(() => {
    if (feedback) {
      triggerShake(10);
      try {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } catch {
        // Haptics unavailable (e.g. simulator) — ignore.
      }
    }

    let start = performance.now();
    let raf: ReturnType<typeof requestAnimationFrame>;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      progress.value = t;
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        triggerShake(14);
        try {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        } catch {
          // Haptics unavailable (e.g. simulator) — ignore.
        }
        if (onExpire) onExpire();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sparkCount = 6;

  return (
    <Animated.View
      style={useAnimatedStyle(() => {
        const t = progress.value;
        const shakeX = shake.x.value;
        const shakeY = shake.y.value;
        const angle = Math.atan2(dirY, dirX);
        return {
          transform: [
            { translateX: x + (endX - x) * t + shakeX },
            { translateY: y + (endY - y) * t + shakeY },
            { rotate: (angle * 180) / Math.PI + 'deg' },
            { scaleX: 1 + 0.4 * t },
            { scaleY: 1 - 0.2 * t },
          ],
          opacity: withTiming(1 - t * 0.35, { duration }),
        };
      })}
      pointerEvents="none"
    >
      {Array.from({ length: sparkCount }).map((_, i) => (
        <Spark key={i} i={i} endX={endX} endY={endY} progress={progress} duration={duration} />
      ))}
      <Svg width={34} height={34}>
        <Defs>
          <RadialGradient id="pawGrad" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <Stop offset="100%" stopColor="#E2E8F0" stopOpacity="0.6" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={17} cy={20} rx={9} ry={7} fill="#CBD5E1" opacity={0.8} />
        <Path
          d="M17 4 C10 4 6 10 6 16 C6 22 10 26 17 26 C24 26 28 22 28 16 C28 10 24 4 17 4 Z"
          fill="url(#pawGrad)"
          stroke="#94A3B8"
          strokeWidth={2}
        />
        <Circle cx={11} cy={9} r={3} fill="#E2E8F0" opacity="0.7" />
        <Circle cx={17} cy={7} r={3} fill="#E2E8F0" opacity="0.7" />
        <Circle cx={23} cy={9} r={3} fill="#E2E8F0" opacity="0.7" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  spark: {
    position: 'absolute',
    width: 6,
    height: 6,
    backgroundColor: '#FBBF24',
    borderRadius: 3,
    opacity: 0,
  },
});
