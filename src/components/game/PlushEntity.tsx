/**
 * PlushEntity.tsx — a single physics-driven plush entity.
 *
 * Owns its reanimated shared values (created via useSharedValue at the top
 * level of the useBodyShared hook, never via ref access during render) and
 * exposes them to the parent game screen via onSharedReady (invoked in a
 * layout effect, not during render).
 *
 * IMPORTANT: this component must NOT create its own physics world. The game
 * screen owns the single matter-js world and registers these pre-allocated
 * shared values with it. Creating a world per entity (the previous behaviour)
 * spawned N engines + N requestAnimationFrame loops when entering the game and
 * contributed to native crashes.
 */

import { useLayoutEffect, useMemo } from 'react';
import { useSharedValue } from 'react-native-reanimated';

import { PlushCharacter } from '@/components/game/PlushCharacter';
import { BodyShared } from '@/hooks/usePhysics';
import { CharacterId } from '@/lib/characters';

/** Hook owning a stable set of body shared values. */
function useBodyShared(): BodyShared {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const angle = useSharedValue(0);
  const sx = useSharedValue(1);
  const sy = useSharedValue(1);
  const faceX = useSharedValue(1);
  const faceY = useSharedValue(0);
  const speed = useSharedValue(0);
  const airborne = useSharedValue(false);
  return useMemo(
    () => ({ x, y, angle, sx, sy, faceX, faceY, speed, airborne }),
    [x, y, angle, sx, sy, faceX, faceY, speed, airborne]
  );
}

interface PlushEntityProps {
  id: string;
  type: 'player' | 'bot' | 'boss' | 'item';
  character: CharacterId;
  /** Spawn X (world units). */
  spawnX: number;
  /** Spawn Y (world units). */
  spawnY: number;
  /** Render diameter in logical pixels. */
  size: number;
  /** Whether this entity is player-controlled. */
  controlled: boolean;
  /** Tint overlay color for player differentiation. */
  tint?: string;
  /** Flip horizontally based on facing. */
  flipX?: boolean;
  /** Floating name tag text (shown above the character). */
  nameTag?: string;
  /** Name tag text color. */
  nameTagColor?: string;
  /** ZIndex for Y-axis depth sorting. */
  zIndex?: number;
  /** Callback receiving this entity's shared values (layout effect, not render). */
  onSharedReady?: (id: string, shared: BodyShared) => void;
}

export function PlushEntity({
  id,
  character,
  size,
  controlled,
  tint,
  flipX = false,
  nameTag,
  nameTagColor,
  zIndex,
  onSharedReady,
}: PlushEntityProps) {
  // Stable shared values (same object reference across renders).
  const shared: BodyShared = useBodyShared();

  // Expose shared values to the parent after layout (not during render).
  // The parent registers them with its single physics world.
  useLayoutEffect(() => {
    if (onSharedReady) onSharedReady(id, shared);
  }, [onSharedReady, id, shared]);

  return (
    <PlushCharacter
      character={character}
      x={shared.x}
      y={shared.y}
      angle={shared.angle}
      squash={shared}
      speed={shared.speed}
      airborne={shared.airborne}
      faceX={shared.faceX}
      size={size}
      tint={controlled ? tint : undefined}
      flipX={flipX}
      nameTag={controlled ? nameTag : undefined}
      nameTagColor={controlled ? nameTagColor : undefined}
      zIndex={zIndex}
    />
  );
}
