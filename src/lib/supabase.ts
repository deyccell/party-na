/**
 * Supabase client for Online 2-Player Room (Realtime Broadcast).
 *
 * Fill in the placeholder values below with your real Supabase project URL and
 * anon key (from Supabase Project Settings -> API). Until then the client
 * degrades gracefully to offline/local-only mode so the rest of the app still
 * compiles and runs.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      // Keep Realtime lightweight; we only use broadcast, not presence/postgres changes.
      global: { headers: { 'x-Client-Info': 'party-na-game' } },
    });
  }
  return client;
}

/** Broadcast a game event to everyone in the room channel. */
export async function broadcastToRoom(
  roomCode: string,
  event: string,
  payload: unknown,
): Promise<void> {
  try {
    const sb = getSupabase();
    const channel = sb.channel(`room:${roomCode}`);
    await channel.subscribe();
    await channel.send({
      type: 'broadcast',
      event,
      payload,
    });
    // Unsubscribe quickly — broadcast is fire-and-forget per message in this model.
    // In a production build you'd keep the channel open for the match duration.
    await sb.removeChannel(channel);
  } catch (err) {
    // Supabase not configured or offline: swallow so offline play still works.
    if (__DEV__) {
      console.warn('[Supabase broadcast skipped]', (err as Error).message);
    }
  }
}

/** Subscribe to a room's broadcast stream. Returns an unsubscribe function. */
export function subscribeToRoom(roomCode: string, onEvent: (e: { event: string; payload: unknown }) => void) {
  const sb = getSupabase();
  const channel = sb.channel(`room:${roomCode}`);

  channel.on('broadcast', { event: '*' }, (payload) => {
    onEvent({ event: payload.event ?? 'message', payload: payload.payload ?? {} });
  });

  try {
    channel.subscribe();
  } catch {
    // offline / misconfigured
  }

  return () => {
    sb.removeChannel(channel).catch(() => {
      /* ignore */
    });
  };
}

/** Lightweight offline fallback when Supabase is unavailable. */
export const OFFLINE_MODE = SUPABASE_URL.includes('placeholder');
