import type { GameEngineContract } from '../contracts';

/** 4. Motor de santuario y cuidado (implementado en Fase 4). */
export const sanctuaryEngineMeta: GameEngineContract = {
  id: 'sanctuary',
  name: 'Motor de Santuario y Cuidado',
  description:
    'Hábitats personales, asignación validada, indicadores de bienestar temporales, alimentación, interacciones y afinidad.',
  readiness: 'implemented',
  phaseTarget: 'Fase 4',
};

export * from './wellbeingEngine';
export * from './sanctuaryEngine';
export * from './feedingEngine';
