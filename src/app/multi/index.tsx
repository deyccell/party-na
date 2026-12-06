/**
 * src/app/multi/index.tsx — Online 2-Player Room.
 *
 * Enter a 4-letter room code (e.g. CAPY) to create or join a room. Two players
 * on separate iPhones brawl over Supabase Realtime Broadcast. Degrades
 * gracefully to offline mode when Supabase isn't configured.
 * Includes a compact player name input persisted locally via AsyncStorage.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';

import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { OFFLINE_MODE } from '@/lib/supabase';
import { storage } from '@/lib/storage';

const DEFAULT_NAME = 'PLAYER 1';

export default function MultiScreen() {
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

  const [code, setCode] = useState('CAPY');
  const [name, setName] = useState(DEFAULT_NAME);
  const [nameLoading, setNameLoading] = useState(true);
  const [joining, setJoining] = useState(false);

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

  const handleJoin = useCallback(() => {
    const c = code.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    if (!c || c.length < 1) {
      Alert.alert('Room code', 'Enter a 4-letter code like CAPY');
      return;
    }
    setJoining(true);
    // Small delay so the user sees feedback, then launch the game room.
    setTimeout(() => {
      setJoining(false);
      void router.push(`/game?mode=online&name=${encodeURIComponent(name)}`);
    }, 400);
  }, [code, name]);

  return (
    <View style={styles.root}>
      <StatusBar style="auto" />
      <View style={styles.header}>
        <Text style={styles.title}>Online Room</Text>
        <Text style={styles.subtitle}>2-player brawler over Supabase Realtime</Text>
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

      <View style={styles.card}>
        <Text style={styles.label}>Room Code (4 letters)</Text>
        <TextInput
          style={styles.input}
          value={code}
          onChangeText={setCode}
          maxLength={4}
          autoCapitalize="characters"
          placeholder="CAPY"
          placeholderTextColor="#9CA3AF"
        />
        {OFFLINE_MODE && (
          <Text style={styles.offline}>
            ⚠ Supabase not configured — running in offline/local mode
          </Text>
        )}
      </View>

      <TouchableOpacity
        style={[styles.btn, joining && styles.btnDisabled]}
        onPress={handleJoin}
        disabled={joining}
      >
        <Text style={styles.btnText}>{joining ? 'Joining…' : 'Create / Join Room'}</Text>
      </TouchableOpacity>

      <View style={styles.hint}>
        <Text style={styles.hintText}>
          Share the same code with a friend on another iPhone, then both tap{" "}
          “Create / Join Room.”
        </Text>
      </View>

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
    padding: 24,
  },
  header: {
    marginBottom: 30,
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
  card: {
    backgroundColor: '#1F2937',
    borderRadius: 18,
    padding: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#9CA3AF',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    backgroundColor: '#111827',
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    textAlignVertical: 'center',
    height: 60,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#3B82F6',
    marginBottom: 12,
  },
  offline: {
    fontSize: 12,
    color: '#F59E0B',
    textAlign: 'center',
    marginBottom: 8,
  },
  btn: {
    backgroundColor: '#3B82F6',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  hint: {
    marginBottom: 24,
  },
  hintText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 20,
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
