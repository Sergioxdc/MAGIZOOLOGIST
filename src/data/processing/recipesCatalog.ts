import type { ProcessingRecipe } from '@/core/types';

/**
 * Recetas iniciales de las dos familias independientes del departamento PROCESSING
 * (Documento Maestro v1.0 §7.8 y §10.5–10.6):
 * - Procesamiento: transforma materias primas en materiales procesados.
 * - Fabricación: produce consumibles y suministros para actividades.
 */
export const PROCESSING_RECIPES_CATALOG: readonly ProcessingRecipe[] = [
  {
    id: 'rec-proc-esencia-suave',
    family: 'procesamiento',
    name: 'Destilar Esencia Suave',
    description: 'Transforma musgo rúnico en esencia suave de calidad refinada.',
    durationSeconds: 30,
    currencyCost: 15,
    inputs: [{ itemId: 'mat-musgo-runico', quantity: 3 }],
    output: { itemId: 'mat-esencia-suave', quantity: 2, quality: 'buena' },
  },
  {
    id: 'rec-proc-pizarra-pulida',
    family: 'procesamiento',
    name: 'Tratar Corteza y Pizarra',
    description: 'Aprovecha corteza plateada para refinar fragmentos de pizarra.',
    durationSeconds: 45,
    currencyCost: 20,
    inputs: [{ itemId: 'mat-corteza-plateada', quantity: 3 }],
    output: { itemId: 'mat-fragmento-pizarra', quantity: 2, quality: 'buena' },
  },
  {
    id: 'rec-fab-infusion-lucidez',
    family: 'fabricacion',
    name: 'Elaborar Infusión de Lucidez',
    description: 'Produce un consumible que otorga +45 XP de jugador.',
    durationSeconds: 40,
    currencyCost: 25,
    inputs: [
      { itemId: 'mat-musgo-runico', quantity: 2 },
      { itemId: 'mat-esencia-suave', quantity: 1 },
    ],
    output: { itemId: 'cons-infusion-lucidez', quantity: 1, quality: 'normal' },
  },
  {
    id: 'rec-fab-folio-campo',
    family: 'fabricacion',
    name: 'Encuadernar Folio de Campo',
    description: 'Prepara un folio útil que aporta +5 puntos de conocimiento.',
    durationSeconds: 35,
    currencyCost: 20,
    inputs: [{ itemId: 'mat-corteza-plateada', quantity: 2 }],
    output: { itemId: 'cons-cuaderno-anotado', quantity: 1, quality: 'normal' },
  },
];

export function getRecipeById(recipeId: string): ProcessingRecipe | undefined {
  return PROCESSING_RECIPES_CATALOG.find((r) => r.id === recipeId);
}
