import type { GameEngineContract } from '../contracts';

/** 3. Motor de exploración y captura (implementado en Fase 3). */
export const explorationEngineMeta: GameEngineContract = {
  id: 'exploration',
  name: 'Motor de Exploración y Captura',
  description:
    'Regiones ilustradas, zonas explorables, rastreo de pistas, encuentros con comportamientos propios y sistema de captura integrado con el motor de criaturas.',
  readiness: 'implemented',
  phaseTarget: 'Fase 3',
};

export * from './captureEngine';
export * from './explorationEngine';
