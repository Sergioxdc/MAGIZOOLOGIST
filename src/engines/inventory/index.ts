import type { GameEngineContract } from '../contracts';

/** 6. Motor de inventario y equipamiento (implementado en Fase 7). */
export const inventoryEngineMeta: GameEngineContract = {
  id: 'inventory',
  name: 'Motor de Inventario y Equipamiento',
  description:
    'Inventario centralizado, 6 rarezas, 8 ranuras exclusivas del jugador y motor centralizado de bonificaciones acotadas.',
  readiness: 'implemented',
  phaseTarget: 'Fase 7',
};

export * from './bonusEngine';
export * from './inventoryEngine';
