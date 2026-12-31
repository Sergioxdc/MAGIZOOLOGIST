import type { GameEngineContract } from './contracts';
import { creaturesEngineMeta } from './creatures';
import { idleEngineMeta } from './idle';
import { explorationEngineMeta } from './exploration';
import { sanctuaryEngineMeta } from './sanctuary';
import { incubationEngineMeta } from './incubation';
import { inventoryEngineMeta } from './inventory';
import { expeditionsEngineMeta } from './expeditions';
import { researchEngineMeta } from './research';
import { socialEngineMeta } from './social';

export type { EngineId, GameEngineContract } from './contracts';

/**
 * Registro central de los 9 motores independientes de MAGIZOOLOGIST.
 * En Fase 1 únicamente declara sus contratos y estado de preparación.
 */
export const ENGINE_REGISTRY: readonly GameEngineContract[] = [
  creaturesEngineMeta,
  idleEngineMeta,
  explorationEngineMeta,
  sanctuaryEngineMeta,
  incubationEngineMeta,
  inventoryEngineMeta,
  expeditionsEngineMeta,
  researchEngineMeta,
  socialEngineMeta,
];
