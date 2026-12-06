/**
 * src/app/solo/index.tsx — Solo Mission stage select.
 *
 * Shows 5 progressive stages with star ratings persisted via AsyncStorage.
 * Tapping a stage launches /game?mode=solo&stage=N.
 */

import { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';

import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { storage, StageId } from '@/lib/storage';

const STAGES: {
  num: StageId;
  name: string;
  objective: string;
}[] = [
  { num: 1, name: 'Backyard Brawl', objective: 'Knock out 3 Golden Retriever bots' },
  { num: 2, name: 'Slippery Iceberg', objective: 'Survive 45s vs rushing Pink Otters' },
  { num: 3, name: 'Orange Rush', objective: 'Score 5 oranges before time expires' },
  { num: 4, name: 'Jelly Bounce', objective: 'Survive the high-knockback arena' },
  { num: 5, name: 'Mega Grizzly Boss', objective: 'Defeat the 2x heavyweight boss' },
];

export default function SoloScreen() {
  useEffect(() => {
    StatusBar.setHidden(true);
    try {
      void ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT
      ).catch(() => {});
    } catch {
      // Orientation lock unavailable — ignore.
    }
    return () => {
      try {
        void ScreenOrientation.unlockAsync().catch(() => {});
      } catch {
        // Ignore.
      }
      StatusBar.setHidden(false);
    };
  }, []);

  const [stars, setStars] = useState<Record<StageId, number>>({
    1: 0, 2: 0, 3: 0, 4: 0, 5: 0,
  });

  useEffect(() => {
    storage.getAllStars().then(setStars);
  }, []);

  const totalStars = Object.values(stars).reduce((a, b) => a + b, 0);

  return (
    <View style={styles.root}>
      <StatusBar style="auto" />
      <View style={styles.header}>
        <Text style={styles.title}>Solo Missions</Text>
        <Text style={styles.subtitle}>5 progressive stages &bull; star ratings saved locally</Text>
        <Text style={styles.total}>Total stars: {totalStars} / 15</Text>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.list}>
          {STAGES.map((s) => {
            const unlocked = true; // all unlocked by default in this build
            const starCount = stars[s.num];
            return (
              <TouchableOpacity
                key={s.num}
                style={[styles.card, unlocked ? styles.cardUnlocked : styles.cardLocked]}
                onPress={() =>
                  unlocked
                    ? void router.push(`/game?mode=solo&stage=${s.num}`)
                    : void 0
                }
              >
                <View style={styles.cardBody}>
                  <Text style={styles.cardNum}>Stage {s.num}</Text>
                  <Text style={styles.cardName}>{s.name}</Text>
                  <Text style={styles.cardObj}>{s.objective}</Text>
                  <View style={styles.stars}>
                    {[1, 2, 3].map((n) => (
                      <Text key={n} style={[styles.star, n <= starCount && styles.starFilled]}>
                        {n <= starCount ? '★' : '☆'}
                      </Text>
                    ))}
                  </View>
                </View>
                <Text style={unlocked ? styles.play : styles.locked}>
                  {unlocked ? 'PLAY' : 'LOCKED'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Text style={styles.backText}>← Main Menu</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B1020',
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 44,
    fontWeight: '900',
    color: '#FBBF24',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#E5E7EB',
    marginTop: 6,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  total: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
  },
  list: {
    gap: 16,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1F2937',
    borderRadius: 18,
    padding: 16,
    height: 100,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  cardUnlocked: {
    borderColor: 'rgba(247, 191, 47, 0.5)',
  },
  cardLocked: {
    opacity: 0.5,
  },
  cardBody: {
    flex: 1,
    marginRight: 12,
  },
  cardNum: {
    fontSize: 15,
    color: '#9CA3AF',
    fontWeight: '700',
  },
  cardName: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  cardObj: {
    fontSize: 13,
    color: '#CBD5E1',
    marginTop: 4,
  },
  stars: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 6,
  },
  star: {
    fontSize: 18,
    color: '#4B5563',
  },
  starFilled: {
    color: '#FBBF24',
  },
  play: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FBBF24',
  },
  locked: {
    fontSize: 15,
    fontWeight: '800',
    color: '#9CA3AF',
  },
  footer: {
    marginTop: 20,
  },
  back: {
    backgroundColor: '#374151',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignSelf: 'flex-start',
  },
  backText: {
    color: '#E5E7EB',
    fontSize: 14,
    fontWeight: '600',
  },
});
