import type { ItemRarity } from '@/core/types';

export interface ItemRarityMeta {
  id: ItemRarity;
  label: string;
  order: number;
  color: string;
  borderColor: string;
  backgroundTint: string;
  bonusMultiplier: number;
  dropWeight: number;
}

export const ITEM_RARITY_LIST: readonly ItemRarity[] = [
  'comun',
  'poco_comun',
  'rara',
  'epica',
  'legendaria',
  'mitica',
];

export const ITEM_RARITY_META: Record<ItemRarity, ItemRarityMeta> = {
  comun: {
    id: 'comun',
    label: 'Común',
    order: 1,
    color: '#b8c4bc',
    borderColor: 'rgba(184, 196, 188, 0.42)',
    backgroundTint: 'rgba(184, 196, 188, 0.12)',
    bonusMultiplier: 1,
    dropWeight: 50,
  },
  poco_comun: {
    id: 'poco_comun',
    label: 'Poco común',
    order: 2,
    color: '#63d1a2',
    borderColor: 'rgba(99, 209, 162, 0.5)',
    backgroundTint: 'rgba(99, 209, 162, 0.14)',
    bonusMultiplier: 1.18,
    dropWeight: 26,
  },
  rara: {
    id: 'rara',
    label: 'Rara',
    order: 3,
    color: '#6bb8ff',
    borderColor: 'rgba(107, 184, 255, 0.55)',
    backgroundTint: 'rgba(107, 184, 255, 0.15)',
    bonusMultiplier: 1.35,
    dropWeight: 13,
  },
  epica: {
    id: 'epica',
    label: 'Épica',
    order: 4,
    color: '#c78cff',
    borderColor: 'rgba(199, 140, 255, 0.58)',
    backgroundTint: 'rgba(199, 140, 255, 0.16)',
    bonusMultiplier: 1.55,
    dropWeight: 7,
  },
  legendaria: {
    id: 'legendaria',
    label: 'Legendaria',
    order: 5,
    color: '#f2c15a',
    borderColor: 'rgba(242, 193, 90, 0.72)',
    backgroundTint: 'rgba(242, 193, 90, 0.18)',
    bonusMultiplier: 1.75,
    dropWeight: 3,
  },
  mitica: {
    id: 'mitica',
    label: 'Mítica',
    order: 6,
    color: '#ff94c8',
    borderColor: 'rgba(255, 148, 200, 0.75)',
    backgroundTint: 'rgba(255, 148, 200, 0.18)',
    bonusMultiplier: 1.95,
    dropWeight: 1,
  },
};
