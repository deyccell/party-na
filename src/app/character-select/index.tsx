/**
 * src/app/character-select/index.tsx — Character selection screen.
 *
 * Displays the 5 custom PNG sprite characters (Berry, Mochi, Sunny, Patches,
 * Sprout) with their sprites rendered via Image resizeMode="contain".
 * Includes a compact player name input (max 14 chars) persisted locally via
 * AsyncStorage. Tapping a character launches the game with the chosen
 * character + name as player 1.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
} from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';

import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { storage } from '@/lib/storage';
import { CHARACTERS, CharacterId, CHARACTER_ORDER } from '@/lib/characters';

const DEFAULT_NAME = 'PLAYER 1';

export default function CharacterSelectScreen() {
  const [selected, setSelected] = useState<CharacterId>('capybara');
  const [name, setName] = useState(DEFAULT_NAME);
  const [nameLoading, setNameLoading] = useState(true);

  useEffect(() => {
    void ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.LANDSCAPE_LEFT
    );
    StatusBar.setHidden(true);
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

  const handleLaunch = useCallback((id: CharacterId) => {
    void router.push(`/game?mode=solo&stage=1&character=${id}&name=${encodeURIComponent(name)}`);
  }, [name]);

  return (
    <View style={styles.root}>
      <StatusBar style="auto" />
      <View style={styles.header}>
        <Text style={styles.title}>Choose Your Plush</Text>
        <Text style={styles.subtitle}>Pick your fighter for the arena</Text>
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

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} horizontal>
        <View style={styles.list}>
          {CHARACTER_ORDER.map((id) => {
            const def = CHARACTERS[id];
            const isSelected = selected === id;
            return (
              <TouchableOpacity
                key={id}
                style={[styles.card, isSelected && styles.cardSelected]}
                onPress={() => {
                  setSelected(id);
                  handleLaunch(id);
                }}
              >
                <View style={styles.cardImageWrap}>
                  <Image
                    source={{ uri: def.sprite }}
                    style={styles.cardImage}
                    resizeMode="contain"
                  />
                </View>
                <View style={styles.cardBody}>
                  <Text style={styles.cardName}>{def.name}</Text>
                  <Text style={styles.cardSpecies}>{def.species}</Text>
                </View>
                {isSelected && <Text style={styles.selectedBadge}>SELECTED</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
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
    marginBottom: 20,
    alignItems: 'center',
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
  scroll: {
    flex: 1,
  },
  list: {
    flexDirection: 'row',
    gap: 16,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: 150,
    height: 200,
    borderRadius: 20,
    backgroundColor: '#1F2937',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  cardSelected: {
    borderColor: '#FBBF24',
  },
  cardImageWrap: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardImage: {
    width: 90,
    height: 90,
  },
  cardBody: {
    alignItems: 'center',
  },
  cardName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cardSpecies: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FBBF24',
    color: '#0B1020',
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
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
