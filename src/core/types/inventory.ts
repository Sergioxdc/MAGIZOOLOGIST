import type { EntityId, IsoTimestamp } from './common';
import type { PlayerEquipmentSlot, PlayerLoadout } from './player';

/** Las 6 rarezas definitivas de los objetos del jugador. */
export type ItemRarity =
  | 'comun'
  | 'poco_comun'
  | 'rara'
  | 'epica'
  | 'legendaria'
  | 'mitica';

/** Las 4 categorías principales del inventario. */
export type ItemCategory =
  | 'equipable'
  | 'material'
  | 'consumible'
  | 'especial';

/**
 * Tipos de bonificación centralizados (exclusivos del jugador).
 * Nunca modifican `baseCharacteristics` ni duplican el multiplicador variocolor ×2.
 */
export type PlayerBonusKey =
  | 'exploration_item_chance'
  | 'exploration_egg_chance'
  | 'exploration_secret_chance'
  | 'exploration_discovery_bonus'
  | 'capture_chance_bonus'
  | 'capture_alert_reduction'
  | 'research_xp_bonus'
  | 'player_xp_bonus'
  | 'idle_efficiency_bonus'
  | 'material_yield_bonus'
  | 'processing_quality_bonus'
  | 'variocolor_find_bonus'
  | 'inventory_capacity_bonus';

export type PlayerBonusMap = Partial<Record<PlayerBonusKey, number>>;

export interface InventoryItemDefinition {
  id: EntityId;
  name: string;
  category: ItemCategory;
  rarity: ItemRarity;
  description: string;
  originLabel: string;
  /** Solo presente cuando category === 'equipable'. */
  equipmentSlot?: PlayerEquipmentSlot;
  bonuses?: PlayerBonusMap;
  /** Efecto descriptivo para consumibles. */
  consumableEffect?: {
    kind: 'xp_jugador' | 'conocimiento' | 'capacidad_nota';
    amount: number;
    label: string;
  };
}

/** Instancia individual de un objeto equipable o único del jugador. */
export interface EquipmentItemInstance {
  instanceId: EntityId;
  itemId: EntityId;
  rarity: ItemRarity;
  originLabel: string;
  obtainedAt: IsoTimestamp;
  bonuses: PlayerBonusMap;
}

/** Calidad de materiales y objetos fabricados (Documento Maestro v1.0 §10). */
export type MaterialQuality = 'normal' | 'buena' | 'excelente';

/** Separación lógica entre almacenes departamentales, mochila y almacenamiento temporal (§10.2–10.4). */
export type StorageGroup = 'departamento' | 'mochila' | 'temporal';

/** Las dos familias independientes del departamento PROCESSING (§7.8). */
export type ProcessingStationFamily = 'procesamiento' | 'fabricacion';

export interface ProcessingRecipe {
  id: EntityId;
  family: ProcessingStationFamily;
  name: string;
  description: string;
  durationSeconds: number;
  currencyCost: number;
  inputs: { itemId: EntityId; quantity: number }[];
  output: { itemId: EntityId; quantity: number; quality: MaterialQuality };
}

/** Pila acumulable para materiales, recursos y consumibles. */
export interface InventoryStack {
  itemId: EntityId;
  quantity: number;
  lastOriginLabel: string;
  updatedAt: IsoTimestamp;
  quality?: MaterialQuality;
  storageGroup?: StorageGroup;
}

/** Estado completo persistible del módulo de Inventario y Equipamiento. */
export interface InventoryModuleState {
  baseCapacity: number;
  /** Moneda principal gratuita (Documento Maestro §10.7). */
  currency?: number;
  /** Instancias individuales (equipables / especiales únicos). */
  equipmentInstances: EquipmentItemInstance[];
  /** Pilas acumulables (materiales / consumibles). */
  stacks: Record<EntityId, InventoryStack>;
  /** Ranuras equipadas exclusivas del jugador (valor = `instanceId`). */
  equipped: PlayerLoadout;
  /** Claves idempotentes ya otorgadas para evitar duplicar recompensas. */
  grantedRewardKeys: EntityId[];
  /** XP acumulada del jugador (progresión gratuita). */
  playerXp: number;
  knowledgePoints: number;
}

export interface ResearchNode {
  id: EntityId;
  branch: 'botanica' | 'etologia' | 'cartografia' | 'artesanato';
  name: string;
  description: string;
  isUnlocked: boolean;
}
