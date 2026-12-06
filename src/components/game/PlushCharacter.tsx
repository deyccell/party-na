/**
 * PlushCharacter.tsx
 *
 * Renders custom transparent PNG sprites for the 5-character roster:
 *   Berry (Capybara), Mochi (Pink Otter), Sunny (Golden Retriever),
 *   Patches (Calico Cat), Sprout (Green Frog).
 *
 * 2.5D juice features:
 *   - Dynamic ground shadow that scales down when airborne (plain View — no SVG).
 *   - Squash-and-stretch spring physics on dash / jump / slap impacts.
 *   - Playful waddle tilt (±8°) while moving.
 *   - Floating high-contrast name tag pill above the character's head.
 *   - ZIndex depth sorting for Y-axis overlap.
 *
 * iOS SAFETY: SharedValues are only ever read inside `useAnimatedStyle` worklets
 * and only applied to a standard `<Animated.View>`. We never pass animated
 * styles or SharedValues to `<Svg>` or `<Image>` (that path crashes the native
 * Reanimated/SVG JSI bridge on iOS in SDK 58).
 */

import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, SharedValue } from 'react-native-reanimated';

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
  /** Facing direction (-1 = left, +1 = right), read on the UI thread. */
  faceX?: SharedValue<number>;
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
 * Implemented as a plain styled View (borderRadius 999) instead of SVG, which
 * avoids the react-native-svg + Reanimated native crash on iOS.
 */
function GroundShadow({
  size,
  airborne,
}: {
  size: number;
  airborne: SharedValue<boolean>;
}) {
  const shadowStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: airborne.value ? 0.45 : 1 }],
      opacity: airborne.value ? 0.45 : 1,
    };
  }, [airborne]);

  return (
    <Animated.View style={[styles.shadowContainer, shadowStyle]} pointerEvents="none">
      <View
        style={[
          styles.shadowBlob,
          { width: size * 0.62, height: size * 0.2 },
        ]}
      />
    </Animated.View>
  );
}

/**
 * Floating name tag pill rendered above the character's head.
 * Color-coded by player for quick identification in chaotic brawls.
 */
function NameTag({ name, color }: { name: string; color?: string }) {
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
    faceX,
    size = DEFAULT_SIZE,
    flipX = false,
    tint,
    nameTag,
    nameTagColor,
    zIndex,
  } = props;

  const def = CHARACTERS[character];
  const sprite = def.sprite;

  // Single animated style: translate + rotate (+ waddle) + squash/stretch.
  // Everything runs in one worklet on the UI thread.
  const animatedStyle = useAnimatedStyle(() => {
    const direction = faceX ? (faceX.value < 0 ? -1 : 1) : flipX ? -1 : 1;
    const scaleX = squash.sx.value * direction;
    const waddle = speed.value > 0.15 ? speed.value * WADDLE_TILT_DEG : 0;
    return {
      transform: [
        { translateX: x.value },
        { translateY: y.value },
        { rotate: `${radToDeg(angle.value) + waddle}deg` },
        { scaleX },
        { scaleY: squash.sy.value },
      ],
    };
  }, [x, y, angle, squash, speed, flipX, faceX]);

  return (
    <Animated.View
      style={[styles.container, animatedStyle, zIndex != null && { zIndex }]}
      pointerEvents="box-none"
    >
      <GroundShadow size={size} airborne={airborne} />

      {/* Sprite is a plain <Image> inside the standard Animated.View. */}
      <Image
        source={sprite}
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

      {nameTag && <NameTag name={nameTag} color={nameTagColor} />}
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
  shadowBlob: {
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.22)',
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
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
