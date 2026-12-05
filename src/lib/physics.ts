/**
 * Physics constants & collision categories for the 2.5D plush brawler.
 *
 * matter-js uses bitmask categories. We keep them here so bodies, filters and
 * collision callbacks all agree.
 */

export const PHYSICS = {
  /** World gravity (top-down arena -> near zero, slight downward drift for weight feel) */
  gravity: { x: 0, y: 0.15 },
  /** How many physics sub-steps per frame (higher = more stable stacks/collisions) */
  subSteps: 8,
  /** Target fixed timestep (seconds) for the matter engine */
  tickRate: 1 / 60,
  /** Air friction / damping applied to every body so plushies don't slide forever */
  airFriction: 0.04,
} as const;

/** Collision category bitmasks. */
export const CATEGORY = {
  PLAYER: 0x0001, // 1
  BOT: 0x0002, // 2
  ITEM: 0x0004, // 4
  ARENA_BOUNDARY: 0x0008, // 8
  PAW_PROJECTILE: 0x0010, // 16
  BOSS: 0x0020, // 32
} as const;

/** Which categories each body type collides with. */
export const COLLIDES_WITH = {
  PLAYER: CATEGORY.BOT | CATEGORY.ITEM | CATEGORY.ARENA_BOUNDARY | CATEGORY.PAW_PROJECTILE,
  BOT: CATEGORY.PLAYER | CATEGORY.ITEM | CATEGORY.ARENA_BOUNDARY | CATEGORY.PAW_PROJECTILE,
  ITEM: CATEGORY.PLAYER | CATEGORY.BOT | CATEGORY.ARENA_BOUNDARY,
  ARENA_BOUNDARY:
    CATEGORY.PLAYER | CATEGORY.BOT | CATEGORY.ITEM | CATEGORY.PAW_PROJECTILE | CATEGORY.BOSS,
  PAW_PROJECTILE: CATEGORY.PLAYER | CATEGORY.BOT | CATEGORY.ARENA_BOUNDARY | CATEGORY.BOSS,
  BOSS: CATEGORY.PLAYER | CATEGORY.BOT | CATEGORY.ITEM | CATEGORY.ARENA_BOUNDARY | CATEGORY.PAW_PROJECTILE,
} as const;

/** Restitution (bounciness) presets by material. */
export const RESTITUTION = {
  PLUSH: 0.35,
  BOUNCY: 0.8,
  ICE: 0.1,
  RUBBER_HAMMER: 0.5,
} as const;

/** Friction presets by surface. */
export const FRICTION = {
  NORMAL: 0.6,
  ICE: 0.02,
  JELLY: 0.9,
} as const;

/** Body density presets (mass = density * area). */
export const DENSITY = {
  LIGHT: 0.001,
  NORMAL: 0.004,
  HEAVY: 0.012,
  BOSS: 0.025,
} as const;

/** Arena geometry (2.5D tilted floor). All in matter-js world units. */
export const ARENA = {
  radius: 260,
  edgeThickness: 44, // visible cliff thickness
  wallHeight: 120, // physics wall height
  friction: FRICTION.NORMAL,
} as const;
