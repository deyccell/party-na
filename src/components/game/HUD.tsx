/**
 * HUD.tsx — heads-up display: timer, score, star rating, mode label.
 */

import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

interface HUDProps {
  mode: 'solo' | 'online' | 'couch';
  stageLabel?: string;
  timeLeft?: number; // seconds
  score?: number;
  stars?: number; // 0..3
  onBack?: () => void;
}

export function HUD({ mode, stageLabel, timeLeft, score, stars = 0, onBack }: HUDProps) {
  const pulse = useAnimatedStyle(() => ({
    transform: [{ scale: withTiming(1) }],
  }));

  const timeSec = timeLeft != null ? Math.max(0, Math.ceil(timeLeft)) : 0;

  return (
    <View style={styles.container}>
      {onBack && (
        <View style={styles.back}>
          <Animated.Text style={[styles.btnText, pulse]}>← Back</Animated.Text>
        </View>
      )}

      <View style={styles.center}>
        {stageLabel && (
          <View style={styles.stagePill}>
            <Text style={styles.stageText}>{stageLabel}</Text>
          </View>
        )}
        {timeLeft != null && (
          <View style={styles.timer}>
            <Text style={styles.timerText}>{timeSec}</Text>
          </View>
        )}
        {score != null && (
          <View style={styles.score}>
            <Text style={styles.scoreText}>⭐ {score}</Text>
          </View>
        )}
      </View>

      <View style={styles.modeBadge}>
        <Text style={styles.modeText}>
          {mode === 'solo' ? 'SOLO' : mode === 'online' ? 'ONLINE ROOM' : 'COUCH CO-OP'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    pointerEvents: 'box-none',
  },
  back: {
    alignSelf: 'flex-start',
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textShadowColor: '#000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  center: {
    alignItems: 'center',
  },
  stagePill: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 4,
  },
  stageText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  timer: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 4,
  },
  timerText: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
  },
  score: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  scoreText: {
    color: '#FBBF24',
    fontSize: 16,
    fontWeight: '800',
  },
  modeBadge: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  modeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
