import type { ModuleReadiness } from '@/core/types';

export interface GameEngineContract {
  readonly id: EngineId;
  readonly name: string;
  readonly description: string;
  readonly readiness: ModuleReadiness;
  readonly phaseTarget: string;
}

export type EngineId =
  | 'creatures'
  | 'idle'
  | 'exploration'
  | 'sanctuary'
  | 'incubation'
  | 'inventory'
  | 'expeditions'
  | 'research'
  | 'social';
