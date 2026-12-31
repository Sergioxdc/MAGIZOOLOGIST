import type { InventoryItemDefinition, PlayerBonusKey } from '@/core/types';

export const BONUS_LABELS: Record<PlayerBonusKey, { label: string; isFlat?: boolean }> = {
  exploration_item_chance: { label: 'Hallazgo de objetos' },
  exploration_egg_chance: { label: 'Hallazgo de huevos' },
  exploration_secret_chance: { label: 'Descubrimiento de secretos' },
  exploration_discovery_bonus: { label: 'Descubrimiento en exploración' },
  capture_chance_bonus: { label: 'Probabilidad de captura' },
  capture_alert_reduction: { label: 'Reducción de alerta' },
  research_xp_bonus: { label: 'XP de investigación' },
  player_xp_bonus: { label: 'XP de jugador' },
  idle_efficiency_bonus: { label: 'Eficiencia de actividades' },
  material_yield_bonus: { label: 'Recolección de materiales' },
  processing_quality_bonus: { label: 'Calidad en procesamiento' },
  variocolor_find_bonus: { label: 'Probabilidad variocolor' },
  inventory_capacity_bonus: { label: 'Capacidad de inventario', isFlat: true },
};

/**
 * Catálogo inicial de objetos originales de MAGIZOOLOGIST (Fase 7).
 * Todo el equipamiento es EXCLUSIVO del jugador. Las criaturas nunca equipan objetos.
 */
export const ITEMS_CATALOG: readonly InventoryItemDefinition[] = [
  // AMULETOS
  {
    id: 'amuleto-suerte',
    name: 'Amuleto de la Suerte',
    category: 'equipable',
    rarity: 'rara',
    equipmentSlot: 'amuleto',
    description: 'Tallado en cuarzo claro; aumenta ligeramente la probabilidad de avistar variantes variocolor.',
    originLabel: 'Hallazgo especial en Lago Escondido',
    bonuses: { variocolor_find_bonus: 0.03, exploration_secret_chance: 0.04 },
  },
  {
    id: 'colgante-afinidad',
    name: 'Colgante de Artesanía',
    category: 'equipable',
    rarity: 'poco_comun',
    equipmentSlot: 'amuleto',
    description: 'Emite un calor sosegado que favorece la calidad en las estaciones de procesamiento.',
    originLabel: 'Progresión inicial del Santuario',
    bonuses: { processing_quality_bonus: 0.12 },
  },
  {
    id: 'medallon-descubridor',
    name: 'Medallón del Descubridor',
    category: 'equipable',
    rarity: 'epica',
    equipmentSlot: 'amuleto',
    description: 'Sello antiguo de la Orden del Códice que facilita hallar nidos y secretos ocultos.',
    originLabel: 'Escondites del Bosque de los Susurros',
    bonuses: { exploration_secret_chance: 0.09, exploration_egg_chance: 0.05 },
  },

  // MANOS / HERRAMIENTAS
  {
    id: 'guantes-captura',
    name: 'Guantes de Captura',
    category: 'equipable',
    rarity: 'poco_comun',
    equipmentSlot: 'manos',
    description: 'Cuero flexible con forro suave que mejora ligeramente la eficacia y calma al capturar.',
    originLabel: 'Dotación inicial del Magizoologista',
    bonuses: { capture_chance_bonus: 0.06, capture_alert_reduction: 0.08 },
  },
  {
    id: 'catalejo-magico',
    name: 'Catalejo Mágico',
    category: 'equipable',
    rarity: 'rara',
    equipmentSlot: 'herramienta',
    description: 'Lentes afinadas para distinguir pistas y detalles a larga distancia.',
    originLabel: 'Recompensa de Exploración',
    bonuses: { exploration_discovery_bonus: 0.1, exploration_item_chance: 0.05 },
  },
  {
    id: 'kit-investigacion',
    name: 'Kit de Investigación',
    category: 'equipable',
    rarity: 'poco_comun',
    equipmentSlot: 'herramienta',
    description: 'Estuche compacto de frascos y plumas que acelera el análisis de descubrimientos.',
    originLabel: 'Recompensa de Investigación',
    bonuses: { research_xp_bonus: 0.12, exploration_discovery_bonus: 0.06 },
  },

  // ACCESORIOS
  {
    id: 'diario-campo',
    name: 'Diario de Campo',
    category: 'equipable',
    rarity: 'comun',
    equipmentSlot: 'accesorio',
    description: 'Cuaderno encuadernado a mano que incrementa el aprovechamiento de cada estudio.',
    originLabel: 'Dotación inicial del Magizoologista',
    bonuses: { research_xp_bonus: 0.08, player_xp_bonus: 0.06 },
  },
  {
    id: 'brujula-encantada',
    name: 'Brújula Encantada',
    category: 'equipable',
    rarity: 'rara',
    equipmentSlot: 'accesorio',
    description: 'Aguja sensible a claros inexplorados y senderos ocultos.',
    originLabel: 'Exploración del Bosque de los Susurros',
    bonuses: { exploration_item_chance: 0.08, exploration_egg_chance: 0.04 },
  },
  {
    id: 'lupa-arcana',
    name: 'Lupa Arcana',
    category: 'equipable',
    rarity: 'epica',
    equipmentSlot: 'accesorio',
    description: 'Revela matices imperceptibles en pistas, huevos y reliquias.',
    originLabel: 'Escondites antiguos',
    bonuses: { exploration_discovery_bonus: 0.12, research_xp_bonus: 0.1 },
  },

  // CABEZA, CUERPO, CALZADO, MOCHILA
  {
    id: 'sombrero-senderista',
    name: 'Sombrero del Senderista',
    category: 'equipable',
    rarity: 'comun',
    equipmentSlot: 'cabeza',
    description: 'Ala ancha tejida para proteger del rocío en arboledas húmedas.',
    originLabel: 'Dotación inicial del Magizoologista',
    bonuses: { idle_efficiency_bonus: 0.04 },
  },
  {
    id: 'capa-musgo',
    name: 'Capa de Musgo Tejido',
    category: 'equipable',
    rarity: 'poco_comun',
    equipmentSlot: 'cuerpo',
    description: 'Indumentaria silenciosa que ayuda a no sobresaltar a las criaturas salvajes.',
    originLabel: 'Progresión del Santuario',
    bonuses: { capture_alert_reduction: 0.1, capture_chance_bonus: 0.04 },
  },
  {
    id: 'botas-explorador',
    name: 'Botas del Explorador',
    category: 'equipable',
    rarity: 'poco_comun',
    equipmentSlot: 'calzado',
    description: 'Suela flexible pensada para largas jornadas en el bosque y tareas de recolección.',
    originLabel: 'Dotación inicial del Magizoologista',
    bonuses: { idle_efficiency_bonus: 0.07, material_yield_bonus: 0.06 },
  },
  {
    id: 'mochila-encantada',
    name: 'Mochila Encantada',
    category: 'equipable',
    rarity: 'rara',
    equipmentSlot: 'mochila',
    description: 'Costuras espaciales discretas que amplían la capacidad del inventario.',
    originLabel: 'Progresión gratuita del jugador',
    bonuses: { inventory_capacity_bonus: 12 },
  },

  // MATERIALES Y RECURSOS (acumulables por cantidad)
  {
    id: 'mat-corteza-plateada',
    name: 'Corteza plateada',
    category: 'material',
    rarity: 'comun',
    description: 'Corteza ligera empleada en preparaciones y futuras recetas de fabricación.',
    originLabel: 'Actividades de Exploración',
  },
  {
    id: 'mat-musgo-runico',
    name: 'Musgo rúnico',
    category: 'material',
    rarity: 'comun',
    description: 'Brote suave frecuente en claros sombríos y actividades de Botánica.',
    originLabel: 'Actividades de Botánica',
  },
  {
    id: 'mat-fragmento-pizarra',
    name: 'Fragmento de pizarra',
    category: 'material',
    rarity: 'poco_comun',
    description: 'Mineral firme procedente de zonas rocosas y grutas musgosas.',
    originLabel: 'Exploración y Gruta Musgosa',
  },
  {
    id: 'mat-pluma-sombria',
    name: 'Pluma sombría',
    category: 'material',
    rarity: 'rara',
    description: 'Pluma increíblemente ligera asociada a actividades de Rastreo.',
    originLabel: 'Actividades de Rastreo',
  },
  {
    id: 'mat-esencia-suave',
    name: 'Esencia suave',
    category: 'material',
    rarity: 'poco_comun',
    description: 'Extracto básico obtenido en Alquimia para futuras recetas.',
    originLabel: 'Actividades de Alquimia',
  },

  // CONSUMIBLES
  {
    id: 'cons-infusion-lucidez',
    name: 'Infusión de Lucidez',
    category: 'consumible',
    rarity: 'poco_comun',
    description: 'Bebida herbal que otorga +45 XP al jugador al utilizarla.',
    originLabel: 'Dotación inicial y futuras recetas',
    consumableEffect: {
      kind: 'xp_jugador',
      amount: 45,
      label: '+45 XP de jugador',
    },
  },
  {
    id: 'cons-cuaderno-anotado',
    name: 'Folio de Campo',
    category: 'consumible',
    rarity: 'comun',
    description: 'Recopilación de apuntes que otorga +5 puntos de conocimiento.',
    originLabel: 'Actividades de Investigación',
    consumableEffect: {
      kind: 'conocimiento',
      amount: 5,
      label: '+5 Conocimiento',
    },
  },

  // ESPECIALES
  {
    id: 'esp-sello-orden',
    name: 'Sello de la Orden del Códice',
    category: 'especial',
    rarity: 'legendaria',
    description: 'Emblema honorífico que acredita el inicio del viaje del magizoologista.',
    originLabel: 'Iniciación en el Santuario',
  },
];

export function getItemDefinitionById(itemId: string): InventoryItemDefinition | undefined {
  return ITEMS_CATALOG.find((item) => item.id === itemId);
}

/** Mapeo auxiliar para convertir etiquetas del ProvisionalRewardsLedger en IDs de catálogo. */
export const REWARD_LABEL_TO_ITEM_ID: Record<string, string> = {
  'Corteza plateada': 'mat-corteza-plateada',
  'Musgo rúnico': 'mat-musgo-runico',
  'Fragmento de pizarra': 'mat-fragmento-pizarra',
  'Pluma sombría': 'mat-pluma-sombria',
  'Esencia suave': 'mat-esencia-suave',
};
