/**
 * SplitControls.tsx — 2-player same-device couch co-op controls.
 *
 * Player 1 (left): thumbstick + Slap/Dash/Grab.
 * Player 2 (right): thumbstick + Slap/Dash/Grab.
 * Both players share one screen; input is tracked independently and reported
 * via callbacks so the game can drive two separate physics bodies.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { VirtualThumbstick } from '@/components/game/VirtualThumbstick';
import { ActionButtons } from '@/components/game/ActionButtons';

interface SplitControlsProps {
  /** Player 1 input callback. */
  onP1Input: (input: { x: number; y: number; touching: boolean }) => void;
  /** Player 2 input callback. */
  onP2Input: (input: { x: number; y: number; touching: boolean }) => void;
  /** Player 1 actions. */
  onP1Slap: () => void;
  onP1Dash: () => void;
  onP1Grab: () => void;
  /** Player 2 actions. */
  onP2Slap: () => void;
  onP2Dash: () => void;
  onP2Grab: () => void;
  disabled?: boolean;
}

export function SplitControls({
  onP1Input,
  onP2Input,
  onP1Slap,
  onP1Dash,
  onP1Grab,
  onP2Slap,
  onP2Dash,
  onP2Grab,
  disabled,
}: SplitControlsProps) {
  return (
    <View style={styles.container}>
      {/* Player 1 (left side) */}
      <View style={styles.player}>
        <View style={styles.sideLabel}>PLAYER 1</View>
        <VirtualThumbstick onChange={onP1Input} />
        <ActionButtons
          onSlap={onP1Slap}
          onDash={onP1Dash}
          onGrab={onP1Grab}
          disabled={disabled}
        />
      </View>

      {/* Player 2 (right side) */}
      <View style={styles.player}>
        <View style={styles.sideLabel}>PLAYER 2</View>
        <VirtualThumbstick onChange={onP2Input} />
        <ActionButtons
          onSlap={onP2Slap}
          onDash={onP2Dash}
          onGrab={onP2Grab}
          disabled={disabled}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 30,
  },
  player: {
    alignItems: 'center',
    width: '45%',
  },
  sideLabel: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: '#FFFFFF',
    marginBottom: 8,
    textShadowColor: '#000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
