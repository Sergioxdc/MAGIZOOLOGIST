import type { CaptureMethodId, CaptureToolDefinition } from '@/core/types';

/**
 * Herramientas y objetos de captura para el inventario temporal de demostración (Fase 3).
 * Separado explícitamente del futuro Motor de Inventario definitivo.
 */
export const DEMO_CAPTURE_TOOLS: readonly CaptureToolDefinition[] = [
  {
    id: 'cebo-luminoso',
    name: 'Cebo luminoso',
    category: 'cebo',
    description: 'Pequeña esfera de néctar dorado que emite destellos suaves ideales para especies curiosas.',
    defaultQuantityDemo: 6,
    compatibleMethod: 'cebo_atractivo',
    affinitySpeciesIds: ['brillin'],
    baseBonus: 0.22,
    alertDelta: -14,
  },
  {
    id: 'fruta-aromatica',
    name: 'Fruta aromática',
    category: 'cebo',
    description: 'Fruto dulce de aroma herbal apreciado por criaturas tranquilas y robustas.',
    defaultQuantityDemo: 6,
    compatibleMethod: 'cebo_atractivo',
    affinitySpeciesIds: ['ramafiel', 'rocadraco'],
    baseBonus: 0.2,
    alertDelta: -12,
  },
  {
    id: 'polvo-tranquilizante',
    name: 'Polvo tranquilizante',
    category: 'tranquilizacion',
    description: 'Preparado ficticio de musgo dulce que reduce el estado de alerta sin dañar a la criatura.',
    defaultQuantityDemo: 5,
    compatibleMethod: 'tranquilizacion',
    affinitySpeciesIds: ['ramafiel', 'velumbrio', 'rocadraco', 'lunacorno'],
    baseBonus: 0.16,
    alertDelta: -26,
  },
  {
    id: 'senuelo-magico',
    name: 'Señuelo mágico',
    category: 'atraccion',
    description: 'Objeto tallado que imita una vibración arcana tenue para despertar el interés de especies sensibles.',
    defaultQuantityDemo: 4,
    compatibleMethod: 'cebo_atractivo',
    affinitySpeciesIds: ['brillin', 'velumbrio', 'lunacorno'],
    baseBonus: 0.24,
    alertDelta: -10,
  },
  {
    id: 'red-captura',
    name: 'Red de captura',
    category: 'herramienta',
    description: 'Red tejida con fibras flexibles y acolchadas para una contención segura.',
    defaultQuantityDemo: 5,
    compatibleMethod: 'herramienta_captura',
    affinitySpeciesIds: ['brillin', 'velumbrio'],
    baseBonus: 0.18,
    alertDelta: 14,
  },
  {
    id: 'trampa-no-danina',
    name: 'Trampa no dañina',
    category: 'herramienta',
    description: 'Mecanismo rúnico de sujeción suave diseñado para especies fuertes o territoriales.',
    defaultQuantityDemo: 4,
    compatibleMethod: 'herramienta_captura',
    affinitySpeciesIds: ['rocadraco', 'velumbrio'],
    baseBonus: 0.22,
    alertDelta: 10,
  },
  {
    id: 'esencia-atraccion',
    name: 'Esencia de atracción',
    category: 'atraccion',
    description: 'Extracto sutil del bosque que calma el entorno y resulta muy eficaz ante criaturas esquivas.',
    defaultQuantityDemo: 4,
    compatibleMethod: 'preparacion_entorno',
    affinitySpeciesIds: ['ramafiel', 'lunacorno'],
    baseBonus: 0.26,
    alertDelta: -20,
  },
];

export function getCaptureToolById(toolId: string): CaptureToolDefinition | undefined {
  return DEMO_CAPTURE_TOOLS.find((tool) => tool.id === toolId);
}

export function createInitialDemoToolsInventory(): Record<string, number> {
  const inventory: Record<string, number> = {};
  for (const tool of DEMO_CAPTURE_TOOLS) {
    inventory[tool.id] = tool.defaultQuantityDemo;
  }
  return inventory;
}

export const CAPTURE_METHODS: readonly {
  id: CaptureMethodId;
  label: string;
  description: string;
  baseBonus: number;
  alertDelta: number;
}[] = [
  {
    id: 'aproximacion_suave',
    label: 'Aproximación suave',
    description: 'Avanzar despacio respetando el espacio de la criatura.',
    baseBonus: 0.12,
    alertDelta: -10,
  },
  {
    id: 'cebo_atractivo',
    label: 'Cebo o atracción',
    description: 'Usar comida o señuelos acordes a las preferencias de la especie.',
    baseBonus: 0.18,
    alertDelta: -8,
  },
  {
    id: 'preparacion_entorno',
    label: 'Preparar entorno',
    description: 'Reducir el ruido y ajustar la luz para ganar su confianza antes de intentar capturar.',
    baseBonus: 0.1,
    alertDelta: -20,
  },
  {
    id: 'tranquilizacion',
    label: 'Tranquilización',
    description: 'Calmar el estado de alerta de criaturas nerviosas o defensivas.',
    baseBonus: 0.14,
    alertDelta: -24,
  },
  {
    id: 'herramienta_captura',
    label: 'Herramienta de captura',
    description: 'Intentar la contención directa con una red o trampa no dañina.',
    baseBonus: 0.22,
    alertDelta: 14,
  },
];

export function getCaptureMethodById(methodId: CaptureMethodId) {
  return CAPTURE_METHODS.find((method) => method.id === methodId) ?? CAPTURE_METHODS[0];
}
