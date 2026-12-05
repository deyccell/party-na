/**
 * PlushCharacter.tsx
 *
 * Renders custom transparent PNG sprites for the 5-character roster:
 *   Berry (Capybara), Mochi (Pink Otter), Sunny (Golden Retriever),
 *   Patches (Calico Cat), Sprout (Green Frog).
 *
 * 2.5D juice features:
 *   - Dynamic elliptical ground shadow that scales down when airborne.
 *   - Squash-and-stretch spring physics on dash / jump / slap impacts.
 *   - Playful waddle tilt (±8°) while moving.
 *   - Floating high-contrast name tag pill above the character's head.
 *   - ZIndex depth sorting for Y-axis overlap.
 *
 * Position/rotation/squash are driven by reanimated SharedValues (updated by
 * the matter-js physics loop) so transforms run on the UI thread at 60fps.
 */

import React, { useCallback, useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, SharedValue } from 'react-native-reanimated';
import Svg, { Ellipse } from 'react-native-svg';

import { CharacterId, CHARACTERS } from '@/lib/characters';

interface PlushCharacterProps {
  character: CharacterId;
  /** Center X shared value (world units). */
  x: SharedValue<number>;
  /** Center Y shared value (world units). */
  y: SharedValue<number>;
  /** Rotation shared value in radians. */
  angle: SharedValue<number>;
  /** Squash & stretch shared values (1 = normal). */
  squash: { sx: SharedValue<number>; sy: SharedValue<number> };
  /** Movement speed (0..1) used for waddle tilt. */
  speed: SharedValue<number>;
  /** Whether the character is airborne (shadow scales down). */
  airborne: SharedValue<boolean>;
  /** Render diameter in logical pixels. */
  size?: number;
  /** Flip horizontally (facing direction). */
  flipX?: boolean;
  /** Optional tint overlay (for team/player color). */
  tint?: string;
  /** Floating name tag text (shown above the character). */
  nameTag?: string;
  /** Name tag text color. */
  nameTagColor?: string;
  /** ZIndex for Y-axis depth sorting. */
  zIndex?: number;
}

const DEFAULT_SIZE = 140;
const WADDLE_TILT_DEG = 8;

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Dynamic ground shadow — scales down when the character is airborne.
 * Drawn beneath the sprite so it never overlaps the character art.
 */
function GroundShadow({
  size,
  airborne,
}: {
  size: number;
  airborne: SharedValue<boolean>;
}) {
  const r = size / 2;

  const shadowStyle = useAnimatedStyle(() => {
    const scale = airborne.value ? 0.45 : 1;
    const opacity = airborne.value ? 0.10 : 0.18;
    return {
      transform: [{ scale }],
      opacity,
    };
  }, [airborne]);

  return (
    <Animated.View style={[styles.shadowContainer, shadowStyle]}>
      <Svg width={size * 1.2} height={size * 0.35}>
        <Ellipse
          cx={size * 0.6}
          cy={size * 0.28}
          rx={r * 0.55}
          ry={r * 0.22}
          fill="#000000"
        />
      </Svg>
    </Animated.View>
  );
}

/**
 * Floating name tag pill rendered above the character's head.
 * Color-coded by player for quick identification in chaotic brawls.
 */
function NameTag({
  name,
  color,
}: {
  name: string;
  color?: string;
}) {
  return (
    <View style={styles.nameTagContainer}>
      <View style={[styles.nameTagPill, color && { backgroundColor: color }]}>
        <Text style={styles.nameTagText}>{name}</Text>
      </View>
    </View>
  );
}

export function PlushCharacter(props: PlushCharacterProps) {
  const {
    character,
    x,
    y,
    angle,
    squash,
    speed,
    airborne,
    size = DEFAULT_SIZE,
    flipX = false,
    tint,
    nameTag,
    nameTagColor,
    zIndex,
  } = props;

  const def = CHARACTERS[character];
  const sprite = def.sprite;

  // Base transform: translate + rotate + squash/stretch + horizontal flip.
  const baseStyle = useAnimatedStyle(() => {
    const sx = squash.sx.value * (flipX ? -1 : 1);
    return {
      transform: [
        { translateX: x.value },
        { translateY: y.value },
        { rotate: radToDeg(angle.value) + 'deg' },
        { scaleX: sx },
        { scaleY: squash.sy.value },
      ],
    };
  }, [x, y, angle, squash, flipX]);

  // Waddle tilt: ±8° lean based on movement direction and speed.
  // We tilt in the direction of faceX (movement), modulated by speed.
  const waddleStyle = useAnimatedStyle(() => {
    const tilt = speed.value * WADDLE_TILT_DEG;
    // Tilt toward the facing direction: faceX > 0 means moving right.
    const lean = (speed.value > 0.15 ? tilt * (speed.value > 0 ? 1 : -1) : 0);
    return {
      transform: [{ rotateZ: lean + 'deg' }],
    };
  }, [speed]);

  const content = useCallback(() => {
    return (
      <View style={styles.content}>
        <Image
          source={{ uri: sprite }}
          style={[styles.sprite, { width: size, height: size }]}
          resizeMode="contain"
        />
        {tint && (
          <View
            style={[
              styles.tintOverlay,
              { width: size, height: size, backgroundColor: tint },
            ]}
          />
        )}
        {nameTag && (
          <NameTag name={nameTag} color={nameTagColor} />
        )}
      </View>
    );
  }, [sprite, size, tint, nameTag, nameTagColor]);

  const containerStyle = useMemo(
    () => [
      styles.container,
      baseStyle,
      waddleStyle,
      zIndex != null && { zIndex },
    ],
    [baseStyle, waddleStyle, zIndex],
  );

  return (
    <Animated.View style={containerStyle} pointerEvents="box-none">
      <GroundShadow size={size} airborne={airborne} />
      {content()}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  shadowContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 6,
  },
  content: {
    // Relative container so shadow sits below sprite.
  },
  sprite: {
    // Sized by the inline width/height; contain keeps aspect ratio.
  },
  tintOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    opacity: 0.12,
    pointerEvents: 'none',
  },
  nameTagContainer: {
    position: 'absolute',
    top: -26,
    left: '50%',
    transform: [{ translateX: -50 }],
    alignItems: 'center',
    pointerEvents: 'none',
  },
  nameTagPill: {
    backgroundColor: '#000000',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
  nameTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    textShadowColor: '#000',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
  },
});
