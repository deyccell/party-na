/**
 * ScreenShake.ts — reusable screen-shake hook for impact feedback.
 *
 * Returns an animated { x, y } offset plus a trigger function. Call
 * `shake(intensity)` on slap/dash/impact. The offset decays back to zero.
 */

import { useRef } from 'react';
import { useSharedValue, SharedValue, withTiming } from 'react-native-reanimated';

export interface ScreenShake {
  offset: { x: SharedValue<number>; y: SharedValue<number> };
  shake: (intensity?: number) => void;
  stop: () => void;
}

export function useScreenShake(): ScreenShake {
  const offsetX = useSharedValue(0);
  const offsetY = useSharedValue(0);
  // Ref so reassigning the timer handle is not a render-body reassignment.
  const decayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const shake = (intensity = 12) => {
    const jx = (Math.random() - 0.5) * 2 * intensity;
    const jy = (Math.random() - 0.5) * 2 * intensity;
    offsetX.value = withTiming(jx, { duration: 120 });
    offsetY.value = withTiming(jy, { duration: 120 });

    if (decayTimer.current) clearTimeout(decayTimer.current);
    decayTimer.current = setTimeout(() => {
      offsetX.value = withTiming(0, { duration: 200 });
      offsetY.value = withTiming(0, { duration: 200 });
    }, 220);
  };

  const stop = () => {
    if (decayTimer.current) clearTimeout(decayTimer.current);
    offsetX.value = 0;
    offsetY.value = 0;
  };

  return { offset: { x: offsetX, y: offsetY }, shake, stop };
}
