/**
 * src/app/index.tsx — Main menu for the plush-toy arena brawler.
 *
 * Neo-Brutalist menu with three immediate modes: Solo Missions, Online Room and
 * Couch Co-Op. The player-name field is persisted locally, but it renders
 * instantly with a default value and never blocks the first paint.
 */

import { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { storage } from '@/lib/storage';

const DEFAULT_NAME = 'PLAYER 1';

export default function HomeScreen() {
  const [name, setName] = useState(DEFAULT_NAME);
  const [nameLoaded, setNameLoaded] = useState(false);

  // Load the saved name in the background. UI renders immediately with the
  // default name, so a slow AsyncStorage read can never blank the screen.
  useEffect(() => {
    let mounted = true;
    storage
      .getPlayerName()
      .then((saved) => {
        if (mounted && saved) setName(saved);
      })
      .finally(() => {
        if (mounted) setNameLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist edits only after the initial load, so we never overwrite the saved
  // value with the default during startup.
  useEffect(() => {
    if (!nameLoaded) return;
    void storage.setPlayerName(name);
  }, [name, nameLoaded]);

  const handleSolo = () => {
    void router.push('/character-select');
  };

  const handleOnline = () => {
    void router.push('/multi');
  };

  const handleCouch = () => {
    void router.push(`/game?mode=couch&name=${encodeURIComponent(name)}`);
  };

  const handleProgress = async () => {
    const stars = await storage.getAllStars();
    const total = Object.values(stars).reduce((a, b) => a + b, 0);
    Alert.alert('Progress', `Stars earned: ${total}/15`);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header: title + player name, side by side to fit landscape. */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <Text style={styles.title}>PARTY NA</Text>
          <View style={styles.taglinePill}>
            <Text style={styles.tagline}>PLUSH RUMBLE</Text>
          </View>
        </View>

        <View style={styles.nameCard}>
          <Text style={styles.nameLabel}>PLAYER NAME</Text>
          <TextInput
            style={styles.nameInput}
            value={name}
            onChangeText={setName}
            maxLength={14}
            autoCapitalize="characters"
            placeholder={DEFAULT_NAME}
            placeholderTextColor="#8A7F66"
          />
          <Text style={styles.nameHint}>{name.length}/14</Text>
        </View>
      </View>

      {/* Three mode buttons — always rendered on mount. */}
      <View style={styles.modesRow}>
        <TouchableOpacity
          style={[styles.modeCard, styles.soloCard]}
          onPress={handleSolo}
          activeOpacity={0.9}
        >
          <Text style={styles.cardIcon}>🏆</Text>
          <Text style={styles.cardTitle}>SOLO MISSIONS</Text>
          <Text style={styles.cardSub}>5 progressive stages</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeCard, styles.onlineCard]}
          onPress={handleOnline}
          activeOpacity={0.9}
        >
          <Text style={styles.cardIcon}>🌐</Text>
          <Text style={styles.cardTitle}>ONLINE ROOM</Text>
          <Text style={styles.cardSub}>2-player · 4-letter code</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeCard, styles.couchCard]}
          onPress={handleCouch}
          activeOpacity={0.9}
        >
          <Text style={styles.cardIcon}>👥</Text>
          <Text style={styles.cardTitle}>COUCH CO-OP</Text>
          <Text style={styles.cardSub}>Same-device split controls</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footerRow}>
        <TouchableOpacity style={styles.progressBtn} onPress={handleProgress}>
          <Text style={styles.progressText}>CHECK PROGRESS</Text>
        </TouchableOpacity>
        <Text style={styles.footnote}>iOS · Expo SDK 58 · matter-js</Text>
      </View>
    </View>
  );
}

const INK = '#111111';
const CREAM = '#FFF3D6';
const HARD_SHADOW = {
  shadowColor: INK,
  shadowOffset: { width: 4, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: 6,
} as const;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CREAM,
    paddingHorizontal: 22,
    paddingVertical: 16,
    justifyContent: 'space-between',
  },

  // ---- Header -----------------------------------------------------------
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  titleGroup: {
    flexShrink: 1,
  },
  title: {
    fontSize: 44,
    fontWeight: '900',
    color: INK,
    letterSpacing: 2,
  },
  taglinePill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: '#FFD93D',
    borderWidth: 3,
    borderColor: INK,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 2,
    ...HARD_SHADOW,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '900',
    color: INK,
    letterSpacing: 3,
  },

  // ---- Name field -------------------------------------------------------
  nameCard: {
    width: 250,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: INK,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 6,
    ...HARD_SHADOW,
  },
  nameLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: INK,
    letterSpacing: 1,
    marginBottom: 4,
  },
  nameInput: {
    backgroundColor: CREAM,
    color: INK,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    height: 38,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: INK,
  },
  nameHint: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B6047',
    textAlign: 'right',
    marginTop: 2,
  },

  // ---- Mode cards -------------------------------------------------------
  modesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 14,
    flex: 1,
    marginVertical: 14,
    maxHeight: 190,
  },
  modeCard: {
    flex: 1,
    borderWidth: 3,
    borderColor: INK,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    ...HARD_SHADOW,
  },
  soloCard: {
    backgroundColor: '#FFD93D',
  },
  onlineCard: {
    backgroundColor: '#4D96FF',
  },
  couchCard: {
    backgroundColor: '#6BCB77',
  },
  cardIcon: {
    fontSize: 30,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: INK,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  cardSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2B2B2B',
    textAlign: 'center',
  },

  // ---- Footer -----------------------------------------------------------
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: INK,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    ...HARD_SHADOW,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '900',
    color: INK,
    letterSpacing: 1,
  },
  footnote: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B6047',
  },
});
