/**
 * src/app/character-select/index.tsx — Character selection screen.
 *
 * Compact landscape layout for iPhone (~375px height):
 *   ┌──────────────────────────────────────────────────────────────┐
 *   │ ← BACK        CHOOSE YOUR PLUSH        PLAYER NAME [input]    │  ← 52px bar
 *   ├──────────────────────────────────────────────────────────────┤
 *   │  [capy]   [otter]   [dog]   [cat]   [frog]                    │  ← flex: 1
 *   └──────────────────────────────────────────────────────────────┘
 *
 * All five plush sprites render at 80×80 with the character name + species
 * fully visible (no clipping). Name edits persist via AsyncStorage but never
 * block the first paint.
 */

import { useEffect, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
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
  const [nameLoaded, setNameLoaded] = useState(false);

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

  // Load the saved name in the background; UI renders immediately.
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

  // Persist edits only after the initial load.
  useEffect(() => {
    if (!nameLoaded) return;
    void storage.setPlayerName(name);
  }, [name, nameLoaded]);

  const handleLaunch = (id: CharacterId) => {
    void router.push(
      `/game?mode=solo&stage=1&character=${id}&name=${encodeURIComponent(name)}`
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Single compact top header bar (52px). */}
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.9}
        >
          <Text style={styles.backText}>← BACK</Text>
        </TouchableOpacity>

        <Text style={styles.title} numberOfLines={1}>
          CHOOSE YOUR PLUSH
        </Text>

        <View style={styles.nameWrap}>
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
        </View>
      </View>

      {/* Middle row takes all remaining height so cards never clip. */}
      <View style={styles.cardsRow}>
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
              activeOpacity={0.9}
            >
              <Image
                source={def.sprite}
                style={{ width: 80, height: 80 }}
                resizeMode="contain"
              />
              <Text style={styles.cardName} numberOfLines={1}>
                {def.name.toUpperCase()}
              </Text>
              <Text style={styles.cardSpecies} numberOfLines={1}>
                {def.species}
              </Text>
              {isSelected && <Text style={styles.selectedBadge}>✓</Text>}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const INK = '#111111';
const CREAM = '#FFF3D6';
const HARD_SHADOW = {
  shadowColor: INK,
  shadowOffset: { width: 3, height: 3 },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: 5,
} as const;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: CREAM,
  },

  // ---- Compact 52px header bar -----------------------------------------
  headerBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    backgroundColor: '#FFD93D',
    borderBottomWidth: 3,
    borderColor: INK,
  },
  backBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: INK,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...HARD_SHADOW,
  },
  backText: {
    fontSize: 12,
    fontWeight: '900',
    color: INK,
    letterSpacing: 0.5,
  },
  title: {
    flexShrink: 1,
    marginHorizontal: 12,
    fontSize: 20,
    fontWeight: '900',
    color: INK,
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  nameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nameLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: INK,
    letterSpacing: 0.5,
  },
  nameInput: {
    width: 132,
    height: 32,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: INK,
    borderRadius: 6,
    paddingHorizontal: 8,
    color: INK,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },

  // ---- Character cards --------------------------------------------------
  cardsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  card: {
    flex: 1,
    maxWidth: 160,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: INK,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    ...HARD_SHADOW,
  },
  cardSelected: {
    backgroundColor: '#FFD93D',
  },
  cardName: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '900',
    color: INK,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  cardSpecies: {
    fontSize: 9,
    fontWeight: '700',
    color: '#4B4230',
    textAlign: 'center',
  },
  selectedBadge: {
    position: 'absolute',
    top: 4,
    right: 6,
    fontSize: 14,
    fontWeight: '900',
    color: INK,
  },
});
