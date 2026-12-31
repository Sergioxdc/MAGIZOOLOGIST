import type { GameEngineContract } from '../contracts';

/** 2. Motor de actividades Idle (implementado en Fase 5). */
export const idleEngineMeta: GameEngineContract = {
  id: 'idle',
  name: 'Motor de Actividades Idle',
  description:
    'Colas simultáneas para 7 departamentos convencionales, rendimiento centralizado, variocolor ×2 y progreso offline (8 h). INCUBATION permanece independiente.',
  readiness: 'implemented',
  phaseTarget: 'Fase 5',
};

export * from './performanceEngine';
export * from './idleEngine';
