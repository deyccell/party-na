/**
 * src/lib/multiplayer.ts — Online multiplayer network layer.
 *
 * Defines shared types for networked player state (including custom player
 * names) and helpers to broadcast/consume room events over Supabase Realtime.
 * Falls back gracefully when Supabase is not configured.
 */

import {
  broadcastToRoom,
  OFFLINE_MODE,
  getSupabase,
} from '@/lib/supabase';

/** Networked player state broadcast each frame. */
export interface NetworkPlayerState {
  x: number;
  y: number;
  angle: number;
  squash: { sx: number; sy: number };
  name: string;
  character: string;
}

/** Input event payload. */
export interface RoomInput {
  lx: number;
  ly: number;
  slap: boolean;
  dash: boolean;
  grab: boolean;
}

/** Events exchanged over the room broadcast channel. */
export type MultiplayerEvent =
  | { type: 'join'; player: string; character: string; name: string }
  | { type: 'leave'; player: string }
  | { type: 'input'; player: string; input: RoomInput }
  | { type: 'state'; player: string; state: NetworkPlayerState }
  | { type: 'chat'; player: string; text: string };

/** Broadcast a join announcement including the player's chosen name. */
export async function broadcastJoin(
  roomCode: string,
  player: string,
  character: string,
  name: string,
): Promise<void> {
  await broadcastToRoom(roomCode, 'join', { player, character, name });
}

/** Broadcast a leave announcement. */
export async function broadcastLeave(
  roomCode: string,
  player: string,
): Promise<void> {
  await broadcastToRoom(roomCode, 'leave', { player }).catch(() => {
    /* ignore */
  });
}

/** Broadcast a full player state snapshot including name. */
export async function broadcastState(
  roomCode: string,
  player: string,
  state: NetworkPlayerState,
): Promise<void> {
  await broadcastToRoom(roomCode, 'state', { player, ...state });
}

/** Broadcast an input event. */
export async function broadcastInput(
  roomCode: string,
  player: string,
  input: { lx: number; ly: number; slap: boolean; dash: boolean; grab: boolean },
): Promise<void> {
  await broadcastToRoom(roomCode, 'input', { player, ...input });
}

/** Subscribe to a room and route typed events to callbacks. */
export function subscribeToMultiplayerRoom(
  roomCode: string,
  handlers: {
    onJoin?: (e: { player: string; character: string; name: string }) => void;
    onLeave?: (player: string) => void;
    onState?: (e: { player: string; state: NetworkPlayerState }) => void;
    onInput?: (e: { player: string; input: RoomInput }) => void;
    onChat?: (e: { player: string; text: string }) => void;
  },
) {
  const sb = getSupabase();
  const channel = sb.channel(`room:${roomCode}`);

  channel.on('broadcast', { event: '*' }, (payload) => {
    const e = payload as unknown as MultiplayerEvent;
    switch (e.type) {
      case 'join':
        handlers.onJoin?.({
          player: e.player,
          character: e.character,
          name: e.name,
        });
        break;
      case 'leave':
        handlers.onLeave?.(e.player);
        break;
      case 'state':
        handlers.onState?.({
          player: e.player,
          state: e.state,
        });
        break;
      case 'input':
        handlers.onInput?.({
          player: e.player,
          input: e.input,
        });
        break;
      case 'chat':
        handlers.onChat?.({
          player: e.player,
          text: e.text,
        });
        break;
    }
  });

  try {
    channel.subscribe();
  } catch {
    /* offline / misconfigured */
  }

  return () => {
    sb.removeChannel(channel).catch(() => {
      /* ignore */
    });
  };
}

/** Lightweight offline flag. */
export const IS_OFFLINE_MODE = OFFLINE_MODE;
