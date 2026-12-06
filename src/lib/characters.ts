/**
 * Character definitions for the 2.5D plush renderer.
 *
 * Each character loads a custom transparent PNG sprite from assets/characters/.
 * The palette is kept as a fallback (tint overlay) but the vector artwork is no
 * longer the primary render path — custom sprites are used instead.
 *
 * Colors are warm, tactile plush tones inspired by Party Animals.
 */

import type { ImageSourcePropType } from 'react-native';

export type CharacterId = 'capybara' | 'otter' | 'dog' | 'cat' | 'frog';

export interface CharacterDef {
  id: CharacterId;
  /** Display name shown in the character select UI. */
  name: string;
  /** Species subtitle shown in the character select UI. */
  species: string;
  /** Default radius (world units) for physics body. */
  radius: number;
  /** Default density (mass). */
  density: 'light' | 'normal' | 'heavy';
  /** Fallback palette (tint overlay / vector fallback). */
  palette: {
    fur: string;
    furDark: string;
    highlight: string;
    accent: string;
    nose: string;
    eye: string;
  };
  /** Custom transparent PNG sprite (required). */
  sprite: ImageSourcePropType;
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  capybara: {
    id: 'capybara',
    name: 'Berry',
    species: 'Capybara',
    radius: 42,
    density: 'normal',
    palette: {
      fur: '#C99A6B',
      furDark: '#A67C52',
      highlight: '#E8C9A4',
      accent: '#F4A261',
      nose: '#5D4037',
      eye: '#1A1A1A',
    },
    sprite: require('../../assets/characters/capy.png'),
  },
  otter: {
    id: 'otter',
    name: 'Mochi',
    species: 'Pink Otter',
    radius: 44,
    density: 'light',
    palette: {
      fur: '#8D6E63',
      furDark: '#6D4C41',
      highlight: '#D7CCC8',
      accent: '#FFB74D',
      nose: '#4E342E',
      eye: '#1A1A1A',
    },
    sprite: require('../../assets/characters/otter.png'),
  },
  dog: {
    id: 'dog',
    name: 'Sunny',
    species: 'Golden Retriever',
    radius: 40,
    density: 'light',
    palette: {
      fur: '#F4C571',
      furDark: '#D9A54B',
      highlight: '#FDEBD0',
      accent: '#C0392B',
      nose: '#2B2B2B',
      eye: '#1A1A1A',
    },
    sprite: require('../../assets/characters/dog.png'),
  },
  cat: {
    id: 'cat',
    name: 'Patches',
    species: 'Calico Cat',
    radius: 38,
    density: 'light',
    palette: {
      fur: '#E5E4E2',
      furDark: '#9CA3AF',
      highlight: '#F3F4F6',
      accent: '#F59E0B',
      nose: '#374151',
      eye: '#1A1A1A',
    },
    sprite: require('../../assets/characters/cat.png'),
  },
  frog: {
    id: 'frog',
    name: 'Sprout',
    species: 'Green Frog',
    radius: 40,
    density: 'light',
    palette: {
      fur: '#4ADE80',
      furDark: '#15803D',
      highlight: '#BBF7D0',
      accent: '#F59E0B',
      nose: '#166534',
      eye: '#1A1A1A',
    },
    sprite: require('../../assets/characters/frog.png'),
  },
} as const;

export const CHARACTER_ORDER: CharacterId[] = [
  'capybara',
  'otter',
  'dog',
  'cat',
  'frog',
];

/** Resolve the sprite path for a character. */
export function characterSpritePath(id: CharacterId): ImageSourcePropType {
  return CHARACTERS[id].sprite;
}

/** Default physics density value by tier. */
export function densityValue(tier: CharacterDef['density']): number {
  switch (tier) {
    case 'light':
      return 0.0025;
    case 'normal':
      return 0.004;
    case 'heavy':
      return 0.01;
  }
}
