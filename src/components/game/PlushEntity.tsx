/**
 * PlushEntity.tsx — a single physics-driven plush entity.
 *
 * Owns its reanimated shared values (created via useSharedValue at the top
 * level of the useBodyShared hook, never via ref access during render) and
 * registers them with the physics world. Renders PlushCharacter reading its
 * own local shared values.
 *
 * Tracks linear velocity (vx/vy) so the parent can derive movement speed for
 * waddle tilt and airborne state for dynamic ground shadow scaling.
 *
 * Exposes its shared values to the parent via onSharedReady (invoked in a
 * layout effect, not during render) so the parent's physics step can update
 * facing direction without reading refs during render.
 */

import { useEffect, useLayoutEffect, useMemo } from 'react';
import { useSharedValue } from 'react-native-reanimated';

import { PlushCharacter } from '@/components/game/PlushCharacter';
import { usePhysics, BodyShared } from '@/hooks/usePhysics';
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
  type,
  character,
  spawnX,
  spawnY,
  size,
  controlled,
  tint,
  flipX = false,
  nameTag,
  nameTagColor,
  zIndex,
  onSharedReady,
}: PlushEntityProps) {
  const physics = usePhysics();

  // Stable shared values (same object reference across renders).
  const shared: BodyShared = useBodyShared();

  // Register + spawn matter body once.
  useEffect(() => {
    physics.registerShared(id, shared);
    if (type === 'player') physics.spawnPlayer(id, spawnX, spawnY, character);
    else if (type === 'bot') physics.spawnBot(id, spawnX, spawnY, character);
    else if (type === 'boss') physics.spawnBoss(id, spawnX, spawnY);
    else physics.spawnItem(id, spawnX, spawnY);

    return () => {
      physics.unregisterShared(id);
      physics.despawn(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [physics, id, type, character, spawnX, spawnY]);

  // Expose shared values to parent after layout (not during render).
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
      size={size}
      tint={controlled ? tint : undefined}
      flipX={flipX || shared.faceX.value < 0}
      nameTag={controlled ? nameTag : undefined}
      nameTagColor={controlled ? nameTagColor : undefined}
      zIndex={zIndex}
    />
  );
}
