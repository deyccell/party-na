/**
 * matter-js engine factory + body helpers.
 *
 * Keeps all matter-js usage in one place so the rest of the game talks to a
 * small, typed surface. Bodies are created with plush-friendly defaults
 * (soft restitution, air friction, rounded shapes).
 */

import Matter, {
  Engine,
  World,
  Bodies,
  Body,
  Composite,
  Vector,
  Events,
  MouseConstraint,
  Mouse,
  Render,
} from 'matter-js';

import { CATEGORY, COLLIDES_WITH, DENSITY, PHYSICS, RESTITUTION } from '@/lib/physics';

/** Opaque handle to a matter body plus its game-side identity. */
export interface PhysicsBody {
  id: string;
  body: Matter.Body;
  type: 'player' | 'bot' | 'item' | 'boundary' | 'paw' | 'boss';
  /** Optional tag for stage-specific logic (e.g. "boss", "orange"). */
  tag?: string;
}

export interface PhysicsWorld {
  engine: Matter.Engine;
  world: Matter.World;
  add: (body: PhysicsBody) => void;
  remove: (id: string) => void;
  get: (id: string) => PhysicsBody | undefined;
  applyForce: (id: string, force: { x: number; y: number }) => void;
  setVelocity: (id: string, vx: number, vy: number) => void;
  destroy: () => void;
  onCollideStart: (cb: (pair: any) => void) => void;
  step: (delta: number) => void;
}

/** Create a headless matter engine tuned for a tight 60fps brawler. */
export function createEngine(): Matter.Engine {
  const engine = Engine.create();
  engine.gravity.x = PHYSICS.gravity.x;
  engine.gravity.y = PHYSICS.gravity.y;
  engine.timing.timeScale = 1;
  // Disable the built-in render; we drive rendering ourselves via reanimated.
  engine.enableSleeping = false;
  return engine;
}

/** Build a PhysicsWorld around a matter engine. */
export function createPhysicsWorld(): PhysicsWorld {
  const engine = createEngine();
  const { world } = engine;

  const bodies = new Map<string, PhysicsBody>();
  let collideStartCb: ((pair: any) => void) | null = null;

  if (collideStartCb) {
    // placeholder, set below
  }

  Events.on(engine, 'collisionStart', (event) => {
    if (!collideStartCb) return;
    for (const pair of event.pairs) {
      collideStartCb(pair);
    }
  });

  const add = (pb: PhysicsBody) => {
    const b = pb.body;
    b.friction = 0.5;
    b.frictionAir = PHYSICS.airFriction;
    b.restitution = RESTITUTION.PLUSH;
    b.density = DENSITY.NORMAL;
    const area = b.circleRadius
      ? Math.PI * b.circleRadius ** 2
      : (b.bounds.max.x - b.bounds.min.x) * (b.bounds.max.y - b.bounds.min.y);
    b.mass = DENSITY.NORMAL * area;
    Composite.add(world, b);
    bodies.set(pb.id, pb);
  };

  const remove = (id: string) => {
    const pb = bodies.get(id);
    if (pb) {
      Composite.remove(world, pb.body);
      bodies.delete(id);
    }
  };

  const get = (id: string) => bodies.get(id);

  const applyForce = (id: string, force: { x: number; y: number }) => {
    const pb = bodies.get(id);
    if (!pb) return;
    Body.applyForce(pb.body, pb.body.position, force);
  };

  const setVelocity = (id: string, vx: number, vy: number) => {
    const pb = bodies.get(id);
    if (!pb) return;
    Body.setVelocity(pb.body, { x: vx, y: vy });
  };

  const step = (delta: number) => {
    Engine.update(engine, delta, PHYSICS.subSteps);
  };

  const destroy = () => {
    Events.off(engine, 'collisionStart');
    Composite.clear(world, false);
    bodies.clear();
  };

  return {
    engine,
    world,
    add,
    remove,
    get,
    applyForce,
    setVelocity,
    destroy,
    onCollideStart: (cb) => {
      collideStartCb = cb;
    },
    step,
  };
}

/**
 * Create a circular plush body (players, bots, boss).
 * radius in world units. `options` override defaults.
 */
export function makeCircleBody(
  id: string,
  x: number,
  y: number,
  radius: number,
  opts: {
    type: PhysicsBody['type'];
    tag?: string;
    density?: number;
    restitution?: number;
    friction?: number;
    isStatic?: boolean;
    collisionFilter?: Matter.Body['collisionFilter'];
  } = { type: 'player' },
): PhysicsBody {
  const body = Bodies.circle(x, y, radius, {
    label: `plush:${opts.type}`,
    ...opts.collisionFilter,
    collisionFilter: opts.collisionFilter ?? {
      category: CATEGORY[opts.type.toUpperCase() as keyof typeof CATEGORY],
      mask: COLLIDES_WITH[opts.type.toUpperCase() as keyof typeof COLLIDES_WITH],
    },
  });

  return { id, body, type: opts.type, tag: opts.tag };
}

/** Create a rectangular arena boundary wall. */
export function makeBoundary(
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
  angle = 0,
): PhysicsBody {
  const body = Bodies.rectangle(x, y, width, height, {
    isStatic: true,
    angle,
    label: 'arena:boundary',
    collisionFilter: {
      category: CATEGORY.ARENA_BOUNDARY,
      mask: COLLIDES_WITH.ARENA_BOUNDARY,
    },
  });
  return { id, body, type: 'boundary', tag: 'wall' };
}

/** Create a slap paw projectile (short-lived, bouncy). */
export function makePawBody(id: string, x: number, y: number, radius = 22): PhysicsBody {
  const body = Bodies.circle(x, y, radius, {
    isSensor: true,
    label: 'plush:paw',
    restitution: RESTITUTION.BOUNCY,
    collisionFilter: {
      category: CATEGORY.PAW_PROJECTILE,
      mask: COLLIDES_WITH.PAW_PROJECTILE,
    },
  });
  return { id, body, type: 'paw', tag: 'slap' };
}

/** Create an arena item (rubber hammer / chili boost). */
export function makeItemBody(
  id: string,
  x: number,
  y: number,
  width = 34,
  height = 110,
): PhysicsBody {
  const body = Bodies.rectangle(x, y, width, height, {
    label: 'plush:item',
    restitution: RESTITUTION.RUBBER_HAMMER,
    collisionFilter: {
      category: CATEGORY.ITEM,
      mask: COLLIDES_WITH.ITEM,
    },
  });
  return { id, body, type: 'item', tag: 'hammer' };
}

export type { Engine, World, Bodies, Body, Composite, Vector, Events, MouseConstraint, Mouse, Render };
export { Matter };
