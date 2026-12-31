import type { GameEngineContract } from '../contracts';

/** 5. Motor de huevos e incubación (implementado en Fase 6). */
export const incubationEngineMeta: GameEngineContract = {
  id: 'incubation',
  name: 'Motor de Huevos e Incubación',
  description:
    'Descubrimiento de huevos, incubadoras independientes de Idle, condiciones ambientales, criaturas cuidadoras y eclosión integrada con el motor de criaturas.',
  readiness: 'implemented',
  phaseTarget: 'Fase 6',
};

export * from './incubationEngine';
