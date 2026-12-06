/**
 * usePhysics — bridges the matter-js engine (JS thread) with reanimated
 * shared values (UI thread) for buttery-smooth 60fps rendering.
 *
 * Pattern:
 *   1. One matter World lives in a ref, stepped on a requestAnimationFrame loop
 *      with a fixed timestep.
 *   2. Each entity creates its own reanimated shared values (via useSharedValue
 *      at the top of a component / custom hook) and registers them with
 *      registerShared(). The RAF loop reads matter body positions each frame and
 *      writes them to those shared values.
 *   3. Components consume shared values via useAnimatedStyle, so transforms run
 *      on the UI thread at 60fps.
 *   4. On unmount we cancel the loop and destroy the engine.
 */

import { useEffect, useRef, useCallback } from 'react';
import { SharedValue } from 'react-native-reanimated';

import {
  createPhysicsWorld,
  PhysicsWorld,
  makeCircleBody,
  makePawBody,
} from '@/lib/matter';
import { CHARACTERS, CharacterId, densityValue } from '@/lib/characters';
import { CATEGORY, COLLIDES_WITH } from '@/lib/physics';

export type PreStepCallback = (dt: number) => void;

export interface BodyShared {
  x: SharedValue<number>;
  y: SharedValue<number>;
  angle: SharedValue<number>;
  sx: SharedValue<number>;
  sy: SharedValue<number>;
  faceX: SharedValue<number>;
  faceY: SharedValue<number>;
  /** Movement speed magnitude (0..1+), used for waddle tilt. */
  speed: SharedValue<number>;
  /** Whether the character is airborne (shadow scales down). */
  airborne: SharedValue<boolean>;
}

export interface UsePhysicsReturn {
  /** Access the live matter world (call inside handlers/effects, not render). */
  getWorld: () => PhysicsWorld;
  /** Register shared values for an entity id so the RAF loop syncs to them. */
  registerShared: (id: string, shared: BodyShared) => void;
  /** Remove shared values for an id. */
  unregisterShared: (id: string) => void;
  /** Set a callback run each physics step (for input forces / AI). */
  setPreStepCallback: (cb: PreStepCallback | null) => void;
  spawnPlayer: (id: string, x: number, y: number, character: CharacterId) => void;
  spawnBot: (id: string, x: number, y: number, character: CharacterId) => void;
  spawnBoss: (id: string, x: number, y: number) => void;
  spawnItem: (id: string, x: number, y: number) => void;
  spawnPaw: (id: string, x: number, y: number) => void;
  despawn: (id: string) => void;
  applyImpulse: (id: string, fx: number, fy: number) => void;
  setVelocity: (id: string, vx: number, vy: number) => void;
  setAngularVelocity: (id: string, av: number) => void;
  setPaused: (v: boolean) => void;
}

export function usePhysics(): UsePhysicsReturn {
  const worldRef = useRef<PhysicsWorld>(createPhysicsWorld());
  const pausedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const preStepRef = useRef<PreStepCallback | null>(null);

  // id -> shared values, registered by the entity components during render.
  const sharedRef = useRef<Record<string, BodyShared>>({});

  const registerShared = useCallback((id: string, shared: BodyShared) => {
    sharedRef.current[id] = shared;
  }, []);

  const unregisterShared = useCallback((id: string) => {
    delete sharedRef.current[id];
  }, []);

  const spawnPlayer = useCallback(
    (id: string, x: number, y: number, character: CharacterId) => {
      const def = CHARACTERS[character];
      const body = makeCircleBody(id, x, y, def.radius, {
        type: 'player',
        density: densityValue(def.density),
        collisionFilter: {
          category: CATEGORY.PLAYER,
          mask: COLLIDES_WITH.PLAYER,
        },
      });
      worldRef.current.add(body);
    },
    [],
  );

  const spawnBot = useCallback(
    (id: string, x: number, y: number, character: CharacterId) => {
      const def = CHARACTERS[character];
      const body = makeCircleBody(id, x, y, def.radius, {
        type: 'bot',
        density: densityValue(def.density),
        collisionFilter: {
          category: CATEGORY.BOT,
          mask: COLLIDES_WITH.BOT,
        },
      });
      worldRef.current.add(body);
    },
    [],
  );

  const spawnBoss = useCallback((id: string, x: number, y: number) => {
    const def = CHARACTERS.frog;
    const body = makeCircleBody(id, x, y, def.radius * 2, {
      type: 'boss',
      tag: 'boss',
      density: densityValue('heavy'),
      restitution: 0.25,
      collisionFilter: {
        category: CATEGORY.BOSS,
        mask: COLLIDES_WITH.BOSS,
      },
    });
    worldRef.current.add(body);
  }, []);

  const spawnItem = useCallback((id: string, x: number, y: number) => {
    const body = makeCircleBody(id, x, y, 18, {
      type: 'item',
      tag: 'item',
      restitution: 0.6,
      collisionFilter: {
        category: CATEGORY.ITEM,
        mask: COLLIDES_WITH.ITEM,
      },
    });
    worldRef.current.add(body);
  }, []);

  const spawnPaw = useCallback((id: string, x: number, y: number) => {
    const body = makePawBody(id, x, y, 22);
    worldRef.current.add(body);
    setTimeout(() => {
      worldRef.current.remove(id);
      unregisterShared(id);
    }, 450);
  }, [unregisterShared]);

  const despawn = useCallback((id: string) => {
    worldRef.current.remove(id);
    unregisterShared(id);
  }, [unregisterShared]);

  const applyImpulse = useCallback((id: string, fx: number, fy: number) => {
    worldRef.current.applyForce(id, { x: fx, y: fy });
  }, []);

  const setVelocity = useCallback((id: string, vx: number, vy: number) => {
    worldRef.current.setVelocity(id, vx, vy);
  }, []);

  const setAngularVelocity = useCallback((id: string, av: number) => {
    const pb = worldRef.current.get(id);
    if (pb) {
      (pb.body as any).angularVelocity = av;
    }
  }, []);

  const setPaused = useCallback((v: boolean) => {
    pausedRef.current = v;
  }, []);

  const setPreStepCallback = useCallback((cb: PreStepCallback | null) => {
    preStepRef.current = cb;
  }, []);

  const getWorld = useCallback(() => worldRef.current, []);

  useEffect(() => {
    const world = worldRef.current;
    return () => {
      world.destroy();
    };
  }, []);

  // Main simulation loop — fixed timestep, runs on JS thread.
  //
  // SAFETY: this loop only writes to pre-allocated SharedValues (registered
  // once per entity) and plain mutable refs. It never calls setState and never
  // creates new shared values, so it cannot trigger a native UI-thread crash.
  useEffect(() => {
    let cancelled = false;

    const syncSharedValues = () => {
      const world = worldRef.current;
      // for..in avoids allocating a new keys array every frame.
      for (const id in sharedRef.current) {
        const s = sharedRef.current[id];
        const pb = world.get(id);
        if (!pb || !s) continue;

        s.x.value = pb.body.position.x;
        s.y.value = pb.body.position.y;
        s.angle.value = pb.body.angle;

        const vx = pb.body.velocity.x;
        const vy = pb.body.velocity.y;
        const speed = Math.hypot(vx, vy);
        s.speed.value = speed;
        // Consider "airborne" when moving fast (knocked back / dashing / jumping).
        s.airborne.value = speed > 1.5;

        s.sx.value = 1 + (s.sx.value - 1) * 0.82;
        s.sy.value = 1 + (s.sy.value - 1) * 0.82;
        if (Math.abs(s.sx.value - 1) < 0.01) s.sx.value = 1;
        if (Math.abs(s.sy.value - 1) < 0.01) s.sy.value = 1;
      }
    };

    const step = (now: number) => {
      if (cancelled) return;
      try {
        if (pausedRef.current) {
          lastTimeRef.current = now;
        } else {
          const prev = lastTimeRef.current || now;
          let delta = (now - prev) / 1000;
          if (delta > 0.1) delta = 0.1;
          lastTimeRef.current = now;

          if (preStepRef.current) preStepRef.current(delta);
          worldRef.current.step(delta * 1000);
          syncSharedValues();
        }
      } catch (error) {
        // A bad frame must never take down the game or the native UI thread.
        console.warn('[usePhysics] frame error', error);
      }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, []);

  return {
    getWorld,
    registerShared,
    unregisterShared,
    setPreStepCallback,
    spawnPlayer,
    spawnBot,
    spawnBoss,
    spawnItem,
    spawnPaw,
    despawn,
    applyImpulse,
    setVelocity,
    setAngularVelocity,
    setPaused,
  };
}
