import type { FoodDefinition, FoodTypeId } from '@/core/types';

/**
 * Tipos de alimento para el inventario temporal de demostración del santuario (Fase 4).
 * Separado del futuro Motor de Inventario definitivo.
 */
export const SANCTUARY_FOODS: readonly FoodDefinition[] = [
  {
    id: 'frutas',
    name: 'Frutas del Claro',
    description: 'Fruta fresca y dulce ideal para mantener energía y buen ánimo.',
    hungerRestore: 28,
    happinessBonus: 8,
    energyBonus: 6,
    affinityBonus: 3,
    preferredSpeciesIds: ['brillin', 'ramafiel'],
    defaultDemoQuantity: 10,
  },
  {
    id: 'bayas',
    name: 'Bayas del Alba',
    description: 'Bayas suaves con aroma luminoso apreciadas por criaturas curiosas.',
    hungerRestore: 22,
    happinessBonus: 12,
    energyBonus: 5,
    affinityBonus: 4,
    preferredSpeciesIds: ['brillin', 'velumbrio'],
    defaultDemoQuantity: 10,
  },
  {
    id: 'semillas',
    name: 'Semillas Doradas',
    description: 'Granos nutritivos y firmes que aportan vitalidad duradera.',
    hungerRestore: 30,
    happinessBonus: 5,
    energyBonus: 10,
    affinityBonus: 2,
    preferredSpeciesIds: ['rocadraco', 'ramafiel'],
    defaultDemoQuantity: 8,
  },
  {
    id: 'hongos',
    name: 'Hongos de Sombra',
    description: 'Variedad suave cultivada en grutas y troncos húmedos.',
    hungerRestore: 26,
    happinessBonus: 10,
    energyBonus: 8,
    affinityBonus: 4,
    preferredSpeciesIds: ['velumbrio', 'rocadraco'],
    defaultDemoQuantity: 8,
  },
  {
    id: 'nectar',
    name: 'Néctar Bioluminiscente',
    description: 'Gota floral concentrada muy valorada por especies sensibles a la magia.',
    hungerRestore: 24,
    happinessBonus: 16,
    energyBonus: 12,
    affinityBonus: 6,
    preferredSpeciesIds: ['lunacorno', 'brillin'],
    defaultDemoQuantity: 6,
  },
  {
    id: 'especial',
    name: 'Bocado de Armonía',
    description: 'Alimento especial del santuario; preparado para ofrecer bonificaciones futuras.',
    hungerRestore: 40,
    happinessBonus: 20,
    energyBonus: 16,
    affinityBonus: 8,
    preferredSpeciesIds: ['brillin', 'ramafiel', 'velumbrio', 'rocadraco', 'lunacorno'],
    defaultDemoQuantity: 4,
  },
];

export function getFoodById(foodId: FoodTypeId): FoodDefinition | undefined {
  return SANCTUARY_FOODS.find((food) => food.id === foodId);
}

export function createInitialDemoFoodInventory(): Record<FoodTypeId, number> {
  return {
    frutas: 10,
    bayas: 10,
    semillas: 8,
    hongos: 8,
    nectar: 6,
    especial: 4,
  };
}
