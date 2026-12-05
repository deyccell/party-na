/**
 * Arena.tsx — 2.5D tilted floating-island arena.
 *
 * Renders a Party Animals-style floating ring with visible thickness/cliff edge
 * so falling off looks dramatic. Uses react-native-svg so it stays crisp at any
 * resolution and works on iOS/web.
 *
 * Physics bodies are positioned in a top-down matter-js world; this view draws
 * the arena as a tilted parallelogram top-surface plus a thick cliff band below
 * for the 2.5D illusion.
 */

import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  SharedValue,
} from 'react-native-reanimated';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Polygon,
  Ellipse,
  Path,
} from 'react-native-svg';

interface ArenaProps {
  /** Diameter of the playable floor in logical pixels. */
  size: number;
  /** Screen-shake offset applied to the whole arena (from ScreenShake hook). */
  shake?: { x: SharedValue<number>; y: SharedValue<number> };
  /** Border/accent color. */
  accentColor?: string;
}

export function Arena({ size = 520, shake, accentColor = '#F4A261' }: ArenaProps) {
  const r = size / 2;
  const thickness = 70; // cliff edge thickness in px
  const tilt = 0.28; // how "tilted" the floor looks (0 = flat top-down)

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shake?.x.value ?? 0 },
      { translateY: shake?.y.value ?? 0 },
    ],
  }));

  // Tilted floor: parallelogram (top surface). Skewed to suggest perspective.
  const floorPoints = [
    { x: -r * (1 - tilt * 0.5), y: -r },
    { x: r * (1 - tilt * 0.5), y: -r },
    { x: r, y: r * tilt },
    { x: -r, y: r * tilt },
  ];

  // Cliff edge thickness band drawn below the front edge of the floor.
  const cliffPoints = [
    { x: -r, y: r * tilt },
    { x: r, y: r * tilt },
    { x: r * 1.05, y: r * tilt + thickness },
    { x: -r * 1.05, y: r * tilt + thickness },
  ];

  // Outer island silhouette (slightly larger than floor).
  const islandPoints = [
    { x: -r * 1.12, y: -r * 0.9 },
    { x: r * 1.12, y: -r * 0.9 },
    { x: r * 1.18, y: r * tilt * 1.05 + thickness * 1.05 },
    { x: -r * 1.18, y: r * tilt * 1.05 + thickness * 1.05 },
  ];

  return (
    <Animated.View style={[styles.container, shakeStyle]} pointerEvents="none">
      <Svg width={size * 1.3} height={size * 1.3} style={styles.svg}>
        <Defs>
          <LinearGradient id="floorGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#E8E2CE" />
            <Stop offset="55%" stopColor="#D8CFB8" />
            <Stop offset="100%" stopColor="#C9BFA3" />
          </LinearGradient>
          <LinearGradient id="cliffGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#9AA0A6" />
            <Stop offset="100%" stopColor="#6E747A" />
          </LinearGradient>
          <LinearGradient id="rimGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#F5F5F5" />
            <Stop offset="100%" stopColor="#B9B9B9" />
          </LinearGradient>
        </Defs>

        {/* Island drop shadow (fuzzy) underneath the whole floating rock */}
        <Ellipse
          cx={0}
          cy={size * 0.52}
          rx={size * 0.62}
          ry={size * 0.14}
          fill="#000000"
          opacity={0.16}
        />

        {/* Outer island silhouette / cliff side */}
        <Polygon
          points={islandPoints.map((p) => `${p.x + size * 0.65},${p.y + size * 0.62}`).join(' ')}
          fill="#7A7F85"
        />
        <Polygon
          points={islandPoints.map((p) => `${p.x + size * 0.65},${p.y + size * 0.62}`).join(' ')}
          fill="none"
          stroke="#4A4F54"
          strokeWidth={4}
        />

        {/* Cliff thickness band */}
        <Polygon
          points={cliffPoints.map((p) => `${p.x + size * 0.65},${p.y + size * 0.62}`).join(' ')}
          fill="url(#cliffGrad)"
        />
        <Path
          d={`M${-r + size * 0.65},${r * tilt + size * 0.62} L${r + size * 0.65},${r * tilt + size * 0.62}`}
          stroke="#4A4F54"
          strokeWidth={3}
        />

        {/* Floor top surface */}
        <Polygon
          points={floorPoints.map((p) => `${p.x + size * 0.65},${p.y + size * 0.62}`).join(' ')}
          fill="url(#floorGrad)"
        />

        {/* Inner rim line around playable area */}
        <Polygon
          points={floorPoints.map((p) => `${p.x + size * 0.65},${p.y + size * 0.62}`).join(' ')}
          fill="none"
          stroke={accentColor}
          strokeWidth={5}
          opacity={0.55}
        />

        {/* Center goal / spawn marker */}
        <Ellipse cx={size * 0.65} cy={size * 0.62 + r * tilt * 0.4} rx={r * 0.16} ry={r * 0.1} fill="#FFFFFF" opacity={0.12} />
        <Ellipse cx={size * 0.65} cy={size * 0.62 + r * tilt * 0.4} rx={r * 0.08} ry={r * 0.05} fill={accentColor} opacity={0.4} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    // Centered by parent via absolute positioning
  },
  svg: {
    display: 'flex',
  },
});
