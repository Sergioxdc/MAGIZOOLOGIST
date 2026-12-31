import { GAME_RULES } from '@/core/constants/gameRules';
import type { AuthSession, PlayerProfile } from '@/core/types';

export function createInitialPlayerProfile(): PlayerProfile {
  const now = new Date().toISOString();
  return {
    id: 'local-player-001',
    ownerId: 'local-player-001',
    schemaVersion: GAME_RULES.SCHEMA_VERSION,
    displayName: 'Guardabosques Aprendiz',
    title: 'Iniciado de la Orden del Códice',
    sanctuaryName: 'Claro de las Linternas',
    createdAt: now,
    lastActiveAt: now,
    updatedAt: now,
    rank: 1,
    discoveryCount: 0,
    equipment: {},
  };
}

export function createInitialAuthSession(): AuthSession {
  return {
    userId: null,
    mode: 'local_offline',
    lastSyncedAt: null,
  };
}
