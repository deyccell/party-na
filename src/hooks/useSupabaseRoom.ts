/**
 * useSupabaseRoom — Online 2-Player room via Supabase Realtime Broadcast.
 *
 * Two players on separate iPhones join the same 4-letter room code and exchange
 * input/state events. Falls back gracefully to offline/local-only mode when
 * Supabase isn't configured, so Solo/Couch modes never depend on it.
 */

import { useEffect, useRef, useCallback, useState } from 'react';

import {
  broadcastToRoom,
  subscribeToRoom,
  OFFLINE_MODE,
} from '@/lib/supabase';

export type RoomInput = {
  lx: number;
  ly: number;
  slap: boolean;
  dash: boolean;
  grab: boolean;
};

export type RoomState = {
  x: number;
  y: number;
  angle: number;
  squash: { sx: number; sy: number };
  name: string;
};

export type RoomEvent =
  | { type: 'join'; player: string; character: string; name: string }
  | { type: 'leave'; player: string }
  | { type: 'input'; player: string; input: RoomInput }
  | { type: 'state'; player: string; state: RoomState }
  | { type: 'chat'; player: string; text: string };

export interface UseSupabaseRoomReturn {
  roomCode: string | null;
  isConnected: boolean;
  offlineMode: boolean;
  remotePlayers: Record<string, {
    character: string;
    name: string;
    x: number;
    y: number;
    angle: number;
  }>;
  joinRoom: (code: string, player: string, character: string, name: string) => Promise<void>;
  leaveRoom: () => void;
  sendInput: (player: string, input: RoomInput) => void;
  sendState: (player: string, state: RoomState) => void;
  sendChat: (player: string, text: string) => void;
}

export function useSupabaseRoom(): UseSupabaseRoomReturn {
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [remotePlayers, setRemotePlayers] = useState<Record<string, {
    character: string;
    name: string;
    x: number;
    y: number;
    angle: number;
  }>>({});

  const channelRef = useRef<ReturnType<typeof subscribeToRoom> | null>(null);
  const myPlayerRef = useRef<string | null>(null);

  const joinRoom = useCallback(async (code: string, player: string, character: string, name: string) => {
    if (OFFLINE_MODE) {
      setRoomCode(code);
      setIsConnected(false);
      myPlayerRef.current = player;
      return;
    }
    setRoomCode(code);
    myPlayerRef.current = player;

    // Announce join with name
    await broadcastToRoom(code, 'join', { player, character, name });

    const unsub = subscribeToRoom(code, (message) => {
      const e = message.payload as RoomEvent;
      if (e.player === player) return; // ignore our own echo
      setRemotePlayers((prev) => {
        const next = { ...prev };
        if (e.type === 'join') {
          next[e.player] = { character: e.character, name: e.name, x: 0, y: 0, angle: 0 };
        } else if (e.type === 'leave') {
          delete next[e.player];
        } else if (e.type === 'state') {
          next[e.player] = {
            character: next[e.player]?.character ?? 'capybara',
            name: next[e.player]?.name ?? 'PLAYER',
            x: e.state.x,
            y: e.state.y,
            angle: e.state.angle,
          };
        }
        return next;
      });
    });

    channelRef.current = unsub;
    setIsConnected(true);
  }, []);

  const leaveRoom = useCallback(() => {
    if (!roomCode) return;
    if (!OFFLINE_MODE && myPlayerRef.current) {
      broadcastToRoom(roomCode, 'leave', { player: myPlayerRef.current }).catch(() => {
        /* ignore */
      });
    }
    channelRef.current?.();
    channelRef.current = null;
    setRoomCode(null);
    setIsConnected(false);
    setRemotePlayers({});
    myPlayerRef.current = null;
  }, [roomCode]);

  const sendInput = useCallback(
    (player: string, input: RoomInput) => {
      if (!roomCode) return;
      if (OFFLINE_MODE) return;
      void broadcastToRoom(roomCode, 'input', { player, ...input });
    },
    [roomCode],
  );

  const sendState = useCallback(
    (player: string, state: RoomState) => {
      if (!roomCode) return;
      if (OFFLINE_MODE) return;
      void broadcastToRoom(roomCode, 'state', { player, ...state });
    },
    [roomCode],
  );

  const sendChat = useCallback((player: string, text: string) => {
    if (!roomCode) return;
    if (OFFLINE_MODE) return;
    void broadcastToRoom(roomCode, 'chat', { player, text });
  }, [roomCode]);

  useEffect(() => {
    return () => {
      leaveRoom();
    };
  }, [leaveRoom]);

  return {
    roomCode,
    isConnected,
    offlineMode: OFFLINE_MODE,
    remotePlayers,
    joinRoom,
    leaveRoom,
    sendInput,
    sendState,
    sendChat,
  };
}
