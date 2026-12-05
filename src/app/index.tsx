/**
 * src/app/index.tsx — Main menu for the plush-toy arena brawler.
 *
 * Mode selection: Solo Missions, Online 2-Player Room, Local Couch Co-Op.
 * Includes a compact player name input persisted locally via AsyncStorage.
 */

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, Alert } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';

import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { storage } from '@/lib/storage';

const DEFAULT_NAME = 'PLAYER 1';

export default function HomeScreen() {
  const [name, setName] = useState(DEFAULT_NAME);
  const [nameLoading, setNameLoading] = useState(true);

  useEffect(() => {
    void ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.LANDSCAPE_LEFT
    );
    StatusBar.setHidden(false);
    return () => {
      void ScreenOrientation.unlockAsync();
      StatusBar.setHidden(false);
    };
  }, []);

  // Load saved name on mount.
  useEffect(() => {
    storage.getPlayerName().then((saved) => {
      setName(saved || DEFAULT_NAME);
      setNameLoading(false);
    });
  }, []);

  // Persist name whenever it changes.
  useEffect(() => {
    if (nameLoading) return;
    void storage.setPlayerName(name);
  }, [name, nameLoading]);

  const handleSolo = useCallback(() => {
    void router.push('/character-select');
  }, []);

  const handleOnline = () => {
    void router.push('/multi');
  };

  const handleCouch = () => {
    void router.push(`/game?mode=couch&name=${encodeURIComponent(name)}`);
  };

  const handleSelectCharacter = () => {
    void router.push('/character-select');
  };

  return (
    <View style={styles.container}>
      <StatusBar style="auto" />
      <View style={styles.header}>
        <Text style={styles.title}>PARTY NA</Text>
        <Text style={styles.subtitle}>Plush Toy Arena Brawler</Text>
      </View>

      {/* Player name input */}
      <View style={styles.nameCard}>
        <Text style={styles.nameLabel}>PLAYER NAME</Text>
        <TextInput
          style={styles.nameInput}
          value={name}
          onChangeText={setName}
          maxLength={14}
          autoCapitalize="characters"
          placeholder={DEFAULT_NAME}
          placeholderTextColor="#9CA3AF"
        />
        <Text style={styles.nameHint}>{name.length}/14</Text>
      </View>

      <View style={styles.modes}>
        <TouchableOpacity style={styles.card} onPress={handleSolo} activeOpacity={0.85}>
          <View style={styles.cardIcon}>🏆</View>
          <Text style={styles.cardTitle}>Solo Missions</Text>
          <Text style={styles.cardSub}>5 progressive stages + stars</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={handleOnline} activeOpacity={0.85}>
          <View style={styles.cardIcon}>🌐</View>
          <Text style={styles.cardTitle}>Online Room</Text>
          <Text style={styles.cardSub}>2-player via 4-letter code</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={handleCouch} activeOpacity={0.85}>
          <View style={styles.cardIcon}>👥</View>
          <Text style={styles.cardTitle}>Couch Co-Op</Text>
          <Text style={styles.cardSub}>Same-device split controls</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={handleSelectCharacter} activeOpacity={0.85}>
          <View style={styles.cardIcon}>🎭</View>
          <Text style={styles.cardTitle}>Select Character</Text>
          <Text style={styles.cardSub}>Choose your plush fighter</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.footerBtn}
          onPress={async () => {
            const stars = await storage.getAllStars();
            const total = Object.values(stars).reduce((a, b) => a + b, 0);
            Alert.alert('Progress', `Stars earned: ${total}/15`);
          }}
        >
          <Text style={styles.footerText}>Check Progress</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footnote}>
        <Text style={styles.footnoteText}>iOS • Expo SDK 58 • matter-js • reanimated</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 56,
    fontWeight: '900',
    color: '#FBBF24',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 18,
    color: '#E5E7EB',
    marginTop: 8,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  nameCard: {
    backgroundColor: '#1F2937',
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 20,
  },
  nameLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9CA3AF',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  nameInput: {
    backgroundColor: '#111827',
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    textAlignVertical: 'center',
    height: 52,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#3B82F6',
    marginBottom: 6,
  },
  nameHint: {
    fontSize: 11,
    color: '#6B7280',
    textAlign: 'right',
  },
  modes: {
    gap: 20,
  },
  card: {
    width: 300,
    height: 110,
    borderRadius: 20,
    backgroundColor: '#1F2937',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  cardIcon: {
    fontSize: 40,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cardSub: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  footer: {
    marginTop: 40,
  },
  footerBtn: {
    backgroundColor: '#374151',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  footerText: {
    color: '#E5E7EB',
    fontSize: 14,
    fontWeight: '600',
  },
  footnote: {
    marginTop: 30,
  },
  footnoteText: {
    fontSize: 11,
    color: '#6B7280',
  },
});
