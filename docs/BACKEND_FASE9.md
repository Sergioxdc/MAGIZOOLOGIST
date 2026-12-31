# MAGIZOOLOGIST — Fase 9: Backend, Sistema Social y Multijugador

## 1. Evaluación y elección de backend

| Alternativa | Coste inicial | Seguridad / RLS | Transacciones atómicas | Mantenimiento | Compatibilidad Vite + TS |
| --- | --- | --- | --- | --- | --- |
| **Supabase (Elegida)** | Plan gratuito generoso (PostgreSQL + Auth) | **Excelente** (RLS nativo en Postgres) | **Nativa** (RPCs PL/pgSQL con `FOR UPDATE`) | Muy bajo | Excelente |
| Firebase | Plan gratuito generoso | Reglas NoSQL más difíciles de auditar | Limitadas para relaciones complejas | Bajo | Buena |
| Backend propio (Node + Postgres) | Hosting + BD desde el primer mes | Total, pero manual | Nativa | Alto | Buena |

**Decisión:** **Supabase (PostgreSQL + Auth + RLS + RPCs)**. Permite garantizar intercambios atómicos de criaturas, unicidad de grupos activos mediante índices parciales, visitas de solo lectura, autoridad temporal (`get_server_time()`) y seguridad de claves sin exponer secretos privados en el frontend.

## 2. Qué está implementado en código y qué requiere credenciales externas

- **Implementado y listo en el repositorio:**
  - Migración SQL completa: `supabase/migrations/0001_magizoologist_phase9.sql` (tablas, índices, políticas RLS estrictas con `TO authenticated` y `(select auth.uid())`, vista de solo lectura con `security_invoker = true`, RPC `get_server_time()` y RPC atómica `execute_creature_trade()`).
  - Contratos completos de dominio en `src/core/types/social.ts`.
  - Cargador seguro de variables públicas en `src/core/backend/supabaseConfig.ts` y plantilla `.env.example`.
  - Motor puro de validación social, grupos 2–4, equipos 10/15/20, intercambios, mazmorra cooperativa por etapas y migración local en `src/engines/social/socialEngine.ts`.
  - Catálogo de la primera mazmorra por etapas (**Bóveda del Musgo Profundo**) en `src/data/social/coopDungeonsCatalog.ts`.
  - Adaptador `createServerTimeAuthorityProvider()` compatible con `TimeAuthorityProvider` de la Fase 5.
  - Interfaz honesta en `Perfil` (`ProfilePage.tsx`) con previsualización real de migración local y estado exacto del backend.
- **Requiere configuración externa (no simulado):**
  - Crear proyecto en Supabase y aplicar `supabase/migrations/0001_magizoologist_phase9.sql`.
  - Configurar `.env.local` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (nunca `service_role`).
  - Activar inicio de sesión/registro real con múltiples cuentas y pruebas en vivo entre dispositivos.

## 3. Reglas de seguridad aplicadas

1. **RLS habilitado en todas las tablas** de `public` usando `TO authenticated` y `(select auth.uid())` (nunca `auth.role()`).
2. **Nunca se usa `user_metadata`** para autorización.
3. **Intercambios atómicos (`execute_creature_trade`)** con `FOR UPDATE` en orden determinístico y validación de propiedad, doble confirmación y disponibilidad (`assignment_status = 'disponible'`).
4. **Un solo grupo cooperativo activo por jugador** garantizado por índice único parcial `idx_one_active_group_per_player`.
5. **Sin equipamiento en criaturas, sin elementos y sin roles fijos de combate.**
