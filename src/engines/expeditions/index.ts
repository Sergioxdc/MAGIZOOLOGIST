import type { GameEngineContract } from '../contracts';

/** 7. Motor de expediciones y desafíos (implementado en Fase 8). */
export const expeditionsEngineMeta: GameEngineContract = {
  id: 'expeditions',
  name: 'Motor de Expediciones y Desafíos',
  description:
    'Equipos de hasta 5 criaturas, sinergias naturales sin elementos ni roles fijos, 7 tipos de expediciones y contratos futuros para mazmorras cooperativas.',
  readiness: 'implemented',
  phaseTarget: 'Fase 8',
};

export * from './synergyEngine';
export * from './expeditionEngine';
