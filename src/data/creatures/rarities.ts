import type { CharacteristicKey, DiscoveryRarity } from '@/core/types';

export interface RarityMeta {
  id: DiscoveryRarity;
  label: string;
  order: number;
  color: string;
  borderColor: string;
  backgroundTint: string;
  glowColor: string;
}

export const RARITY_LIST: readonly DiscoveryRarity[] = [
  'comun',
  'poco_comun',
  'rara',
  'epica',
  'legendaria',
  'secreta',
];

export const RARITY_META: Record<DiscoveryRarity, RarityMeta> = {
  comun: {
    id: 'comun',
    label: 'Común',
    order: 1,
    color: '#b8c4bc',
    borderColor: 'rgba(184, 196, 188, 0.38)',
    backgroundTint: 'rgba(184, 196, 188, 0.12)',
    glowColor: 'rgba(184, 196, 188, 0.12)',
  },
  poco_comun: {
    id: 'poco_comun',
    label: 'Poco común',
    order: 2,
    color: '#63d1a2',
    borderColor: 'rgba(99, 209, 162, 0.48)',
    backgroundTint: 'rgba(99, 209, 162, 0.14)',
    glowColor: 'rgba(99, 209, 162, 0.18)',
  },
  rara: {
    id: 'rara',
    label: 'Rara',
    order: 3,
    color: '#6bb8ff',
    borderColor: 'rgba(107, 184, 255, 0.52)',
    backgroundTint: 'rgba(107, 184, 255, 0.14)',
    glowColor: 'rgba(107, 184, 255, 0.22)',
  },
  epica: {
    id: 'epica',
    label: 'Épica',
    order: 4,
    color: '#c78cff',
    borderColor: 'rgba(199, 140, 255, 0.55)',
    backgroundTint: 'rgba(199, 140, 255, 0.15)',
    glowColor: 'rgba(199, 140, 255, 0.24)',
  },
  legendaria: {
    id: 'legendaria',
    label: 'Legendaria',
    order: 5,
    color: '#f2c15a',
    borderColor: 'rgba(242, 193, 90, 0.68)',
    backgroundTint: 'rgba(242, 193, 90, 0.16)',
    glowColor: 'rgba(242, 193, 90, 0.28)',
  },
  secreta: {
    id: 'secreta',
    label: 'Secreta',
    order: 6,
    color: '#ff8bc2',
    borderColor: 'rgba(255, 139, 194, 0.68)',
    backgroundTint: 'rgba(255, 139, 194, 0.16)',
    glowColor: 'rgba(255, 139, 194, 0.28)',
  },
};

export interface CharacteristicMeta {
  key: CharacteristicKey;
  label: string;
  shortLabel: string;
}

export const CHARACTERISTIC_META: readonly CharacteristicMeta[] = [
  { key: 'fuerza', label: 'Fuerza', shortLabel: 'FUE' },
  { key: 'resistencia', label: 'Resistencia', shortLabel: 'RES' },
  { key: 'velocidad', label: 'Velocidad', shortLabel: 'VEL' },
  { key: 'inteligencia', label: 'Inteligencia', shortLabel: 'INT' },
  { key: 'percepcion', label: 'Percepción', shortLabel: 'PER' },
  { key: 'afinidadMagica', label: 'Afinidad mágica', shortLabel: 'MAG' },
];
