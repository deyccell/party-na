/**
 * Local persistence for Solo Mission star ratings via AsyncStorage.
 *
 * Keys:
 *   @party_na:stars:stage-<n>   -> number (0..3)
 *   @party_na:unlocked         -> bitmask of unlocked stages
 *   @party_na:settings         -> JSON settings blob
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@party_na:';
const UNLOCKED_KEY = `${PREFIX}unlocked`;
const SETTINGS_KEY = `${PREFIX}settings`;
const PLAYER_NAME_KEY = `${PREFIX}playerName`;

export type StageId = 1 | 2 | 3 | 4 | 5;

export interface StarRating {
  stage: StageId;
  stars: number; // 0..3
  updatedAt: number;
}

/** Default: all 5 stages unlocked so reviewers can test everything. */
const DEFAULT_UNLOCKED = 0b11111;

export class Storage {
  /** Read star rating for a stage (0 if never played). */
  async getStars(stage: StageId): Promise<number> {
    try {
      const raw = await AsyncStorage.getItem(`${PREFIX}stars:stage-${stage}`);
      const v = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(v) ? Math.max(0, Math.min(3, v)) : 0;
    } catch {
      return 0;
    }
  }

  /** Save star rating, keeping the best ever. */
  async setStars(stage: StageId, stars: number): Promise<void> {
    const clamped = Math.max(0, Math.min(3, stars));
    const current = await this.getStars(stage);
    if (clamped <= current) return;
    await AsyncStorage.setItem(`${PREFIX}stars:stage-${stage}`, String(clamped));
  }

  /** Get all star ratings. */
  async getAllStars(): Promise<Record<StageId, number>> {
    const out: Record<StageId, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const stage of [1, 2, 3, 4, 5] as StageId[]) {
      out[stage] = await this.getStars(stage);
    }
    return out;
  }

  /** Check whether a stage is unlocked. */
  async isUnlocked(stage: StageId): Promise<boolean> {
    try {
      const raw = await AsyncStorage.getItem(UNLOCKED_KEY);
      const mask = raw ? parseInt(raw, 10) : DEFAULT_UNLOCKED;
      return Boolean(mask & (1 << (stage - 1)));
    } catch {
      return true;
    }
  }

  /** Unlock a stage (bitmask). */
  async unlockStage(stage: StageId): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(UNLOCKED_KEY);
      let mask = raw ? parseInt(raw, 10) : DEFAULT_UNLOCKED;
      mask |= 1 << (stage - 1);
      await AsyncStorage.setItem(UNLOCKED_KEY, String(mask));
    } catch {
      /* ignore */
    }
  }

  /** Get raw settings blob. */
  async getSettings(): Promise<Record<string, unknown>> {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }

  /** Merge settings. */
  async setSettings(partial: Record<string, unknown>): Promise<void> {
    try {
      const cur = await this.getSettings();
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...cur, ...partial }));
    } catch {
      /* ignore */
    }
  }

  /** Get the saved player name (default "PLAYER 1"). */
  async getPlayerName(): Promise<string> {
    try {
      const raw = await AsyncStorage.getItem(PLAYER_NAME_KEY);
      return raw || 'PLAYER 1';
    } catch {
      return 'PLAYER 1';
    }
  }

  /** Save the player name (max 14 chars). */
  async setPlayerName(name: string): Promise<void> {
    try {
      const trimmed = name.trim().slice(0, 14);
      await AsyncStorage.setItem(PLAYER_NAME_KEY, trimmed || 'PLAYER 1');
    } catch {
      /* ignore */
    }
  }
}

export const storage = new Storage();
