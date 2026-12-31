import type { GameEngineContract } from '../contracts';

/** 9. Sistema multijugador y social (contratos, SQL RLS, migración y reglas listos; requiere credenciales externas). */
export const socialEngineMeta: GameEngineContract = {
  id: 'social',
  name: 'Sistema Multijugador y Social',
  description:
    'Arquitectura Supabase (Auth, Postgres RLS, RPCs atómicas), migración local segura, grupos 2–4, mazmorra por etapas e intercambios.',
  readiness: 'in_development',
  phaseTarget: 'Fase 9 (requiere .env Supabase)',
};

export * from './socialEngine';
