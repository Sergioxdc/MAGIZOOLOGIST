import type { GameEngineContract } from '../contracts';

/** 1. Motor de criaturas y bestiario (implementado en Fase 2). */
export const creaturesEngineMeta: GameEngineContract = {
  id: 'creatures',
  name: 'Motor de Criaturas y Bestiario',
  description:
    'Gestión de especies, ejemplares individuales, características, habilidades naturales, especialidades, personalidades, variocolor (×2) y bestiario.',
  readiness: 'implemented',
  phaseTarget: 'Fase 2',
};

export * from './variocolor';
export * from './progression';
export * from './creatureEngine';
