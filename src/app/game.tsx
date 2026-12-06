/**
 * src/app/game.tsx — Core brawler game screen.
 *
 * Supports three modes via route query params:
 *   ?mode=solo&stage=N   Solo mission stage
 *   ?mode=online         Online 2-player room (Supabase Realtime)
 *   ?mode=couch          Local 2-player same-device split controls
 *
 * Driven by matter-js physics + reanimated shared values for 60fps rendering.
 * Shared values are owned by PlushEntity components (created via useSharedValue
 * at top level), never read via ref.current during render.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as ScreenOrientation from 'expo-screen-orientation';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, router } from 'expo-router';

import { Arena } from '@/components/game/Arena';
import { PlushCharacter } from '@/components/game/PlushCharacter';
import { PlushEntity } from '@/components/game/PlushEntity';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { VirtualThumbstick } from '@/components/game/VirtualThumbstick';
import { ActionButtons } from '@/components/game/ActionButtons';
import { SplitControls } from '@/components/game/SplitControls';
import { HUD } from '@/components/game/HUD';
import { usePhysics, BodyShared } from '@/hooks/usePhysics';
import { useScreenShake } from '@/hooks/useScreenShake';
import { useSupabaseRoom } from '@/hooks/useSupabaseRoom';
import { storage, StageId } from '@/lib/storage';
import { CharacterId } from '@/lib/characters';
import { FRICTION } from '@/lib/physics';

const ARENA_RADIUS = 260;
const ARENA_SIZE = 520;

const MOVE_FORCE = 0.35;
const SLAP_FORCE = 0.018;
const DASH_FORCE = 0.14;
const SLAP_RANGE = 150;
const DASH_COOLDOWN_MS = 700;
const SLAP_COOLDOWN_MS = 500;

const PLAYER_COLORS: Record<string, string> = {
  p1: '#3B82F6',
  p2: '#EF4444',
  bot: '#10B981',
  boss: '#F59E0B',
};

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

type EntityType = 'player' | 'bot' | 'boss' | 'item';

interface Entity {
  id: string;
  type: EntityType;
  character: CharacterId;
  x: number;
  y: number;
  controlled: boolean;
  color: string;
  /** Player name shown on the floating name tag. */
  nameTag?: string;
  /** Name tag color for player differentiation. */
  nameTagColor?: string;
}

interface StageDef {
  name: string;
  objective: string;
  timeLimit: number;
  bots: number;
  botCharacter: CharacterId;
  friction: typeof FRICTION[keyof typeof FRICTION];
  boss: boolean;
}

const STAGES: Record<number, StageDef> = {
  1: {
    name: 'Backyard Brawl',
    objective: 'Knock out 3 Corgi bots',
    timeLimit: 90,
    bots: 3,
    botCharacter: 'dog',
    friction: FRICTION.NORMAL,
    boss: false,
  },
  2: {
    name: 'Slippery Iceberg',
    objective: 'Survive 45s vs rushing Otters',
    timeLimit: 45,
    bots: 4,
    botCharacter: 'otter',
    friction: FRICTION.ICE,
    boss: false,
  },
  3: {
    name: 'Orange Rush',
    objective: 'Score 5 oranges before time expires',
    timeLimit: 60,
    bots: 2,
    botCharacter: 'dog',
    friction: FRICTION.NORMAL,
    boss: false,
  },
  4: {
    name: 'Jelly Bounce',
    objective: 'Survive the high-knockback arena',
    timeLimit: 40,
    bots: 3,
    botCharacter: 'frog',
    friction: FRICTION.JELLY,
    boss: false,
  },
  5: {
    name: 'Mega Grizzly Boss',
    objective: 'Defeat the 2x heavyweight Bear boss',
    timeLimit: 60,
    bots: 0,
    botCharacter: 'frog',
    friction: FRICTION.NORMAL,
    boss: true,
  },
};

function entityDefs(
  mode: 'solo' | 'online' | 'couch',
  stage: StageDef,
  stageNum: number,
  playerCharacter: CharacterId,
  playerName: string,
  playerColor: string,
  p2Name: string
): Entity[] {
  const ents: Entity[] = [];
  const add = (
    id: string,
    type: EntityType,
    character: CharacterId,
    x: number,
    y: number,
    controlled = false
  ) => {
    ents.push({
      id, type, character, x, y,
      controlled,
      color: PLAYER_COLORS[type] ?? '#FFFFFF',
    });
  };

  if (mode === 'couch') {
    add('p1', 'player', playerCharacter, -130, 0, true);
    ents.find((e) => e.id === 'p1')!.nameTag = playerName;
    ents.find((e) => e.id === 'p1')!.nameTagColor = playerColor;
    add('p2', 'player', 'dog', 130, 0, true);
    ents.find((e) => e.id === 'p2')!.nameTag = p2Name;
    ents.find((e) => e.id === 'p2')!.nameTagColor = '#EF4444';
    add('item1', 'item', 'capybara', -50, -90, false);
    add('item2', 'item', 'dog', 60, 90, false);
  } else if (mode === 'online') {
    add('p1', 'player', playerCharacter, -130, 0, true);
    ents.find((e) => e.id === 'p1')!.nameTag = playerName;
    ents.find((e) => e.id === 'p1')!.nameTagColor = playerColor;
    add('item1', 'item', 'dog', 0, -100, false);
  } else {
    add('p1', 'player', playerCharacter, 0, 0, true);
    ents.find((e) => e.id === 'p1')!.nameTag = playerName;
    ents.find((e) => e.id === 'p1')!.nameTagColor = playerColor;
    for (let i = 0; i < stage.bots; i++) {
      const a = (i / Math.max(stage.bots, 1)) * Math.PI * 2;
      add(`bot${i}`, 'bot', stage.botCharacter, Math.cos(a) * 170, Math.sin(a) * 170, false);
    }
    if (stage.boss) {
      add('boss', 'boss', 'frog', 0, -190, false);
    }
    if (stageNum === 3) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        add(`orange${i}`, 'item', 'capybara', Math.cos(a) * 110, Math.sin(a) * 110, false);
      }
    }
  }
  return ents;
}

/**
 * RemotePlayer — renders a networked opponent in online mode.
 * Owns its own shared values (hook-compliant) and springs toward the
 * latest networked position each frame.
 */
function RemotePlayer({
  pid,
  character,
  name,
  nameTagColor,
  x,
  y,
  angle,
}: {
  pid: string;
  character: CharacterId;
  name: string;
  nameTagColor?: string;
  x: number;
  y: number;
  angle: number;
}) {
  const rx = useSharedValue(x);
  const ry = useSharedValue(y);
  const ra = useSharedValue(angle);
  const rsx = useSharedValue(1);
  const rsy = useSharedValue(1);
  const rFaceX = useSharedValue(1);
  const rspeed = useSharedValue(0);
  const rairborne = useSharedValue(false);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: rx.value },
      { translateY: ry.value },
      { rotate: radToDeg(ra.value) + 'deg' },
      { scaleX: rsx.value * (rFaceX.value < 0 ? -1 : 1) },
      { scaleY: rsy.value },
    ],
  }));

  // Spring toward networked position each frame.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability
    rx.value = withSpring(x);
    // eslint-disable-next-line react-hooks/immutability
    ry.value = withSpring(y);
    // eslint-disable-next-line react-hooks/immutability
    ra.value = withSpring(angle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x, y, angle]);

  return (
    <Animated.View
      style={[
        { overflow: 'hidden' },
        style,
      ]}
      pointerEvents="box-none"
    >
      <PlushCharacter
        character={character}
        x={rx}
        y={ry}
        angle={ra}
        squash={{ sx: rsx, sy: rsy }}
        speed={rspeed}
        airborne={rairborne}
        size={120}
        tint={nameTagColor}
        flipX={rFaceX.value < 0}
        nameTag={name}
        nameTagColor={nameTagColor}
      />
    </Animated.View>
  );
}

function GameScreenContent() {
  const params = useLocalSearchParams<{ mode?: string; stage?: string; character?: string; name?: string }>();
  const mode = (params.mode ?? 'solo') as 'solo' | 'online' | 'couch';
  const stageNum = params.stage ? parseInt(params.stage, 10) : 1;
  const selectedCharacter = (params.character ?? 'capybara') as CharacterId;
  const routeName = params.name ?? 'PLAYER 1';
  const stage = STAGES[stageNum] ?? STAGES[1];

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

  const physics = usePhysics();
  const { offset: shake, shake: triggerShake } = useScreenShake();
  const room = useSupabaseRoom();

  const [playerName, setPlayerName] = useState(routeName);
  const [playerNameColor] = useState('#3B82F6');
  const [p2Name, setP2Name] = useState('PLAYER 2');

  // Persist name to local storage when it changes.
  useEffect(() => {
    void storage.setPlayerName(playerName);
  }, [playerName]);

  // Load saved name on mount.
  useEffect(() => {
    storage.getPlayerName().then((saved) => {
      if (saved) setPlayerName(saved);
    });
  }, []);

  const [stageTimer, setStageTimer] = useState(stage.timeLimit);
  const [stars, setStars] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);

  const ents = useMemo(
    () => entityDefs(mode, stage, stageNum, selectedCharacter, playerName, playerNameColor, p2Name),
    [mode, stage, stageNum, selectedCharacter, playerName, playerNameColor, p2Name]
  );

  // Shared values exposed by PlushEntity children (populated in layout effects).
  const sharedRef = useRef<Record<string, BodyShared>>({});
  const registerSharedRef = useCallback((id: string, shared: BodyShared) => {
    sharedRef.current[id] = shared;
  }, []);

  // Input / state refs (mutated only in event handlers & physics step).
  const stickDir = useRef<Record<string, { x: number; y: number }>>({});
  const lastSlap = useRef<Record<string, number>>({});
  const lastDash = useRef<Record<string, number>>({});

  const kOs = useRef(0);

  // ---- Spawn matter bodies + register shared values -----------------------
  useEffect(() => {
    ents.forEach((e) => {
      const s = sharedRef.current[e.id];
      if (!s) return;
      // Register the entity's pre-allocated shared values with the single
      // physics world so the RAF loop can sync positions into them.
      physics.registerShared(e.id, s);
      if (e.type === 'player') physics.spawnPlayer(e.id, e.x, e.y, e.character);
      else if (e.type === 'bot') physics.spawnBot(e.id, e.x, e.y, e.character);
      else if (e.type === 'boss') physics.spawnBoss(e.id, e.x, e.y);
      else physics.spawnItem(e.id, e.x, e.y);
    });

    return () => {
      ents.forEach((e) => {
        physics.unregisterShared(e.id);
        physics.despawn(e.id);
      });
      physics.setPaused(true);
      room.leaveRoom();
    };
  }, [mode, stageNum, stage, physics, room, ents]);

  // Movement + AI — registered as a pre-step callback (runs each physics frame).
  useEffect(() => {
    physics.setPreStepCallback((dt) => {
      const now = Date.now();
      const world = physics.getWorld();
      if (!world) return;

      // Player movement from stick input
      ents.forEach((e) => {
        if (!e.controlled) return;
        const dir = stickDir.current[e.id];
        if (!dir) return;
        physics.applyImpulse(e.id, dir.x * MOVE_FORCE, dir.y * MOVE_FORCE);
      });

      // Bot / boss AI
      ents.forEach((e) => {
        if (e.type !== 'bot' && e.type !== 'boss') return;
        const pb = world.get(e.id);
        if (!pb) return;
        let target: any = null;
        let minD = 1e9;
        ents.forEach((t) => {
          if (!t.controlled) return;
          const tpb = world.get(t.id);
          if (!tpb) return;
          const d = Math.hypot(
            pb.body.position.x - tpb.body.position.x,
            pb.body.position.y - tpb.body.position.y
          );
          if (d < minD) {
            minD = d;
            target = tpb.body;
          }
        });
        if (target) {
          const dx = target.position.x - pb.body.position.x;
          const dy = target.position.y - pb.body.position.y;
          const d = Math.hypot(dx, dy) || 1;
          const aiForce = e.type === 'boss' ? 0.26 : 0.32;
          physics.applyImpulse(e.id, (dx / d) * aiForce, (dy / d) * aiForce);
          const s = sharedRef.current[e.id];
          if (s) {
            s.faceX.value = dx / d;
            s.faceY.value = dy / d;
          }
          if (minD < 75 && (!lastSlap.current[e.id] || now - lastSlap.current[e.id] > 1000)) {
            lastSlap.current[e.id] = now;
            physics.applyImpulse(e.id, (dx / d) * SLAP_FORCE * 70, (dy / d) * SLAP_FORCE * 70);
            physics.setAngularVelocity(e.id, (Math.random() - 0.5) * 0.4);
            triggerShake(8);
          }
        }
      });
      // Broadcast player state (with name) to online room each frame.
      if (mode === 'online') {
        const pb = world.get('p1');
        if (pb) {
          const s = sharedRef.current['p1'];
          room.sendState('p1', {
            x: pb.body.position.x,
            y: pb.body.position.y,
            angle: pb.body.angle,
            squash: { sx: s?.sx.value ?? 1, sy: s?.sy.value ?? 1 },
            name: playerName,
          });
        }
      }
    });
  }, [physics, ents, triggerShake, room, playerName, mode]);

  // ---- Combat actions ------------------------------------------------------
  const handleSlap = useCallback((playerId: string) => {
    const now = Date.now();
    if (!lastSlap.current[playerId] || now - lastSlap.current[playerId] > SLAP_COOLDOWN_MS) {
      lastSlap.current[playerId] = now;
    } else {
      return;
    }
    const world = physics.getWorld();
    const pb = world ? world.get(playerId) : null;
    const s = sharedRef.current[playerId];
    const f = { x: s?.faceX.value ?? 1, y: s?.faceY.value ?? 0 };
    if (!pb) return;
    physics.applyImpulse(playerId, -f.x * SLAP_FORCE * 22, -f.y * SLAP_FORCE * 22);
    ents.forEach((t) => {
      if (t.id === playerId) return;
      const tpb = world.get(t.id);
      if (!tpb) return;
      const dx = tpb.body.position.x - pb.body.position.x;
      const dy = tpb.body.position.y - pb.body.position.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < SLAP_RANGE) {
        const dot = (dx * f.x + dy * f.y) / d;
        if (dot > 0.3) {
          const knock = 1 - d / SLAP_RANGE;
          physics.applyImpulse(t.id, f.x * SLAP_FORCE * 45 * knock, f.y * SLAP_FORCE * 45 * knock);
          physics.setAngularVelocity(t.id, (Math.random() - 0.5) * 0.3);
        }
      }
    });
    if (s) {
      s.sx.value = 1.35;
      s.sy.value = 0.75;
    }
    triggerShake(10);
  }, [physics, triggerShake, ents]);

  const handleDash = useCallback((playerId: string) => {
    const now = Date.now();
    if (!lastDash.current[playerId] || now - lastDash.current[playerId] > DASH_COOLDOWN_MS) {
      lastDash.current[playerId] = now;
    } else {
      return;
    }
    const world = physics.getWorld();
    const pb = world ? world.get(playerId) : null;
    const s = sharedRef.current[playerId];
    const f = { x: s?.faceX.value ?? 1, y: s?.faceY.value ?? 0 };
    if (!pb) return;
    physics.setVelocity(playerId, f.x * DASH_FORCE * 110, f.y * DASH_FORCE * 110);
    if (s) {
      s.sx.value = 1.6;
      s.sy.value = 0.5;
    }
    triggerShake(16);
    ents.forEach((t) => {
      if (t.id === playerId) return;
      const tpb = world.get(t.id);
      if (!tpb) return;
      const dx = tpb.body.position.x - pb.body.position.x;
      const dy = tpb.body.position.y - pb.body.position.y;
      const d = Math.hypot(dx, dy);
      if (d < 95) {
        physics.applyImpulse(t.id, f.x * DASH_FORCE * 55, f.y * DASH_FORCE * 55);
        physics.setAngularVelocity(t.id, (Math.random() - 0.5) * 0.4);
      }
    });
  }, [physics, triggerShake, ents]);

  const handleGrabToggle = useCallback((playerId: string) => {
    // Placeholder grab/throw: impulse a nearby item.
    const world = physics.getWorld();
    const pb = world ? world.get(playerId) : null;
    if (!pb) return;
    const nearest = ents.find((t) => {
      if (t.type !== 'item') return false;
      const tpb = world.get(t.id);
      if (!tpb) return false;
      const d = Math.hypot(
        tpb.body.position.x - pb.body.position.x,
        tpb.body.position.y - pb.body.position.y
      );
      return d < 80;
    });
    if (nearest) {
      const s = sharedRef.current[nearest.id];
      const f = { x: s?.faceX.value ?? 1, y: s?.faceY.value ?? 0 };
      physics.applyImpulse(nearest.id, f.x * 0.13, f.y * 0.13);
      physics.setAngularVelocity(nearest.id, 0.7);
    }
  }, [physics, ents]);

  // ---- Online room ---------------------------------------------------------
  useEffect(() => {
    if (mode !== 'online') return;
    room.joinRoom('CAPY', 'p1', selectedCharacter, playerName);
    return () => {
      room.leaveRoom();
    };
  }, [mode, room, selectedCharacter, playerName]);

  // ---- Solo win/lose logic -------------------------------------------------
  const endSolo = useCallback((won: boolean) => {
    physics.setPaused(true);
    let earned = 0;
    if (won) {
      const timeTaken = stage.timeLimit - stageTimer;
      const base = stage.timeLimit > 0 ? timeTaken : 0;
      if (base <= stage.timeLimit * 0.35) earned = 3;
      else if (base <= stage.timeLimit * 0.7) earned = 2;
      else earned = 1;
    }
    setStars(earned);
    setGameOver(true);
    setWinner(won ? 'p1' : null);
    if (won && stageNum <= 5) {
      void storage.setStars(stageNum as StageId, earned);
      if (stageNum < 5) {
        void storage.unlockStage((stageNum + 1) as StageId);
      }
    }
  }, [physics, stage, stageNum, stageTimer]);

  // ---- Solo stage timer ----------------------------------------------------
  useEffect(() => {
    if (mode !== 'solo') return;
    let timer: ReturnType<typeof setInterval> | null = null;
    if (stage.timeLimit > 0) {
      timer = setInterval(() => {
        setStageTimer((t) => {
          const nt = t - 1;
          if (nt <= 0) {
            endSolo(false);
            return 0;
          }
          return nt;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [mode, stage, endSolo]);

  const checkSoloWin = useCallback(() => {
    if (mode !== 'solo') return;
    const world = physics.getWorld();
    if (!world) return;
    if (stage.boss) {
      const boss = world.get('boss');
      if (boss) {
        const d = Math.hypot(boss.body.position.x, boss.body.position.y);
        if (d > ARENA_RADIUS + 90) {
          endSolo(true);
        }
      }
      return;
    }
    let koCount = 0;
    ents.forEach((b) => {
      if (b.type !== 'bot') return;
      const pb = world.get(b.id);
      if (!pb) return;
      const d = Math.hypot(pb.body.position.x, pb.body.position.y);
      if (d > ARENA_RADIUS + 50) koCount++;
    });
    kOs.current = koCount;
    if (koCount >= stage.bots) {
      endSolo(true);
    }
  }, [mode, stage, physics, endSolo, ents]);

  useEffect(() => {
    if (mode !== 'solo') return;
    const iv = setInterval(checkSoloWin, 300);
    return () => clearInterval(iv);
  }, [mode, checkSoloWin]);

  // ---- Arena bounds: respawn / lose ---------------------------------------
  useEffect(() => {
    const iv = setInterval(() => {
      const world = physics.getWorld();
      if (!world) return;
      ents.forEach((e) => {
        const pb = world.get(e.id);
        if (!pb) return;
        const d = Math.hypot(pb.body.position.x, pb.body.position.y);
        if (d > ARENA_RADIUS + 80) {
          physics.setVelocity(e.id, 0, 0);
          pb.body.position.x = e.x;
          pb.body.position.y = e.y;
          pb.body.velocity.x = 0;
          pb.body.velocity.y = 0;
          if (e.type === 'player' && mode === 'solo') {
            endSolo(false);
          }
        }
      });
    }, 200);
    return () => clearInterval(iv);
  }, [mode, physics, endSolo, ents]);

  // ---- Render ---------------------------------------------------------------
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.x.value }, { translateY: shake.y.value }],
  }));

  return (
    <View style={styles.root}>
      <StatusBar style="auto" />
      <Animated.View style={[styles.stageContainer, shakeStyle]}>
        <Arena size={ARENA_SIZE} shake={shake} accentColor={PLAYER_COLORS.p1} />

        { [...ents]
          // Y-axis depth sorting: characters lower on screen (higher Y) render
          // on top so they properly overlap characters behind them.
          .sort((a, b) => a.y - b.y)
          .map((e, index) => {
            const isItem = e.type === 'item';
            return (
              <PlushEntity
                key={e.id}
                id={e.id}
                type={e.type}
                character={e.character}
                spawnX={e.x}
                spawnY={e.y}
                size={isItem ? 34 : e.type === 'boss' ? 190 : 120}
                controlled={e.controlled}
                tint={e.type === 'player' ? e.color : undefined}
                nameTag={e.nameTag}
                nameTagColor={e.nameTagColor}
                zIndex={index}
                onSharedReady={registerSharedRef}
              />
            );
          })}
      </Animated.View>

      {mode === 'online' && (
        <Animated.View style={styles.stageContainer} pointerEvents="box-none">
          {Object.entries(room.remotePlayers).map(([pid, rp]) => (
            <RemotePlayer
              key={pid}
              pid={pid}
              character={(rp.character as CharacterId) ?? 'capybara'}
              name={rp.name}
              nameTagColor={rp.name === playerName ? '#3B82F6' : '#EF4444'}
              x={rp.x}
              y={rp.y}
              angle={rp.angle}
            />
          ))}
        </Animated.View>
      )}

      {/* Couch co-op name inputs */}
      {mode === 'couch' && (
        <View style={styles.couchNames}>
          <View style={styles.couchNameInput}>
            <Text style={styles.couchNameLabel}>PLAYER 1</Text>
            <TextInput
              style={styles.couchNameTextInput}
              value={playerName}
              onChangeText={setPlayerName}
              maxLength={14}
              autoCapitalize="characters"
              placeholder="PLAYER 1"
              placeholderTextColor="#9CA3AF"
            />
          </View>
          <View style={styles.couchNameInput}>
            <Text style={styles.couchNameLabel}>PLAYER 2</Text>
            <TextInput
              style={styles.couchNameTextInput}
              value={p2Name}
              onChangeText={setP2Name}
              maxLength={14}
              autoCapitalize="characters"
              placeholder="PLAYER 2"
              placeholderTextColor="#9CA3AF"
            />
          </View>
        </View>
      )}

      <View style={styles.controls}>
        {mode === 'couch' ? (
          <SplitControls
            onP1Input={(d) => {
              stickDir.current['p1'] = d;
            }}
            onP2Input={(d) => {
              stickDir.current['p2'] = d;
            }}
            onP1Slap={() => handleSlap('p1')}
            onP1Dash={() => handleDash('p1')}
            onP1Grab={() => handleGrabToggle('p1')}
            onP2Slap={() => handleSlap('p2')}
            onP2Dash={() => handleDash('p2')}
            onP2Grab={() => handleGrabToggle('p2')}
            disabled={gameOver}
          />
        ) : (
          <View style={styles.singleControls}>
            <VirtualThumbstick
              onChange={(d) => {
                stickDir.current['p1'] = d;
              }}
              color="#3B82F6"
            />
            <ActionButtons
              onSlap={() => handleSlap('p1')}
              onDash={() => handleDash('p1')}
              onGrab={() => handleGrabToggle('p1')}
              disabled={gameOver}
            />
          </View>
        )}
      </View>

      <HUD
        mode={mode}
        stageLabel={stage.name}
        timeLeft={stage.timeLimit > 0 ? stageTimer : undefined}
        score={stars}
        onBack={() => {
          router.back();
        }}
      />

      {gameOver && (
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{winner ? 'VICTORY' : 'DEFEATED'}</Text>
            <Text style={styles.modalSub}>
              {winner ? `Stars earned: ${stars}` : 'Knocked off the arena!'}
            </Text>
            {winner ? (
              <TouchableOpacity
                style={styles.modalBtn}
                onPress={() => {
                  setGameOver(false);
                  setWinner(null);
                  setStars(0);
                  physics.setPaused(false);
                  if (stageNum < 5) {
                    router.push(`/game?mode=solo&stage=${stageNum + 1}`);
                  }
                }}
              >
                <Text style={styles.modalBtnText}>Next Stage</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.modalBtn}
                onPress={() => {
                  setGameOver(false);
                  setWinner(null);
                  setStars(0);
                  setStageTimer(stage.timeLimit);
                  physics.setPaused(false);
                }}
              >
                <Text style={styles.modalBtnText}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B1020',
  },
  stageContainer: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  couchNames: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 10,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 12,
    marginBottom: 10,
    width: '100%',
  },
  couchNameInput: {
    alignItems: 'center',
    gap: 6,
  },
  couchNameLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9CA3AF',
    textTransform: 'uppercase',
  },
  couchNameTextInput: {
    backgroundColor: '#111827',
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    width: 120,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  controls: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 22,
  },
  singleControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 24,
  },
  overlay: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: '#1F2937',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FBBF24',
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 12,
    width: 340,
  },
  modalTitle: {
    fontSize: 40,
    fontWeight: '900',
    color: '#FBBF24',
    marginBottom: 8,
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  modalSub: {
    fontSize: 18,
    color: '#E5E7EB',
    marginBottom: 24,
    textAlign: 'center',
  },
  modalBtn: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 8,
  },
  modalBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});

/**
 * Route entry: the entire game is wrapped in an ErrorBoundary so any render
 * error shows an on-screen fallback instead of crashing to the iOS home screen.
 */
export default function GameScreen() {
  return (
    <ErrorBoundary>
      <GameScreenContent />
    </ErrorBoundary>
  );
}
