# Arquitectura de MAGIZOOLOGIST — Fase 1

Este documento describe los cimientos técnicos de **MAGIZOOLOGIST** y las reglas inmutables que deben respetar todas las fases futuras.

## 1. Stack tecnológico y justificación

| Tecnología | Motivo de elección |
| --- | --- |
| **Vite 6** | Arranque instantáneo, HMR rápido y compilación estática optimizada para PWA. |
| **React 19 + TypeScript (strict)** | Ecosistema maduro, componentes declarativos y tipado estricto para proteger las reglas del dominio. |
| **React Router 7** | Navegación limpia entre las 10 secciones principales sin recargas. |
| **Zustand 5** | Gestión de estado ligera, desacoplable de React para que los futuros motores puedan vivir fuera de la UI. |
| **CSS con design tokens** | Control total de la estética de fantasía mágica, glassmorphism sutil, animaciones ligeras y soporte responsive / safe-area sin dependencias pesadas. |
| **PWA nativa (`manifest.webmanifest` + `sw.js`)** | Instalabilidad en escritorio, tablet y móvil con caché del shell y sin conflictos de plugins externos. |
| **Lucide React + SVGs propios** | Iconografía auxiliar consistente combinada con emblemas originales de MAGIZOOLOGIST. |

## 2. Separación de responsabilidades

```text
src/
├── app/            # Arranque, rutas y fuente única de verdad de navegación
├── core/
│   ├── constants/  # Reglas definitivas inmutables (gameRules.ts)
│   ├── types/      # Contratos de dominio (criaturas, jugador, santuario, idle, incubación, social)
│   └── persistence/# Interfaz StorageAdapter + implementación LocalStorageAdapter
├── engines/        # Registro y contratos de los 9 motores independientes futuros
├── state/          # Store estructural ligero (Zustand) preparado para slices de dominio
├── data/           # Metadatos descriptivos de la interfaz de Fase 1
├── components/
│   ├── icons/      # Iconografía original SVG de MAGIZOOLOGIST
│   ├── layout/     # Shell responsive (sidebar escritorio, topbar, barra móvil y cajón)
│   └── ui/         # Componentes visuales reutilizables
├── pages/          # Las 10 secciones principales navegables
└── styles/         # Tokens de diseño, base y layout responsive
```

## 3. Reglas definitivas protegidas por el modelo

- **Interfaz 2D y PWA**: responsive en ordenador, tablet y móvil, instalable como aplicación web progresiva.
- **Sin elementos ni clases fijas**: `CreatureCharacteristics` y `CreatureSpecies` omiten deliberadamente afinidades elementales y roles de combate.
- **Sinergias naturales**: modeladas mediante `SynergyTag`, `SpeciesCompatibility`, habilidades naturales, especialidades y compatibilidades entre especies.
- **Disponibilidad y asignación**: `CreatureInstance.assignment` (`CreatureAssignment`) evita asignaciones simultáneas conflictivas.
- **Variocolor ×2**: `CreatureInstance.isVariocolor` documenta el multiplicador `GAME_RULES.VARIOCOLOR_MULTIPLIER = 2`.
- **Equipamiento exclusivo del jugador**: `PlayerProfile.equipment` define las ranuras del magizoologista; `CreatureInstance` no posee campos de equipamiento.
- **Equipos de hasta 5 criaturas**: `GAME_RULES.MAX_TEAM_SIZE = 5`.
- **Progreso Idle simultáneo con límite inicial de 8 horas**: `GAME_RULES.MAX_OFFLINE_PROGRESS_HOURS = 8`.
- **8 departamentos independientes**: `EXPLORATION`, `TRACKING`, `MAGIZOOLOGY`, `BOTANY`, `ALCHEMY`, `INCUBATION`, `CARE` y `RESEARCH`, con `DepartmentActivityQueue` independiente por cada departamento Idle convencional (`IdleQueueDepartmentId`).
- **Incubación independiente**: `INCUBATION` (`usesConventionalIdleQueue: false`) y `src/core/types/incubation.ts` están separados de las colas Idle convencionales (`src/core/types/idle.ts`).
- **Gratuito y sin pay-to-win**: `GAME_RULES.IS_FREE_TO_PLAY_WITHOUT_MONETIZATION = true`.

## 4. Los 9 motores independientes preparados

1. `src/engines/creatures` — Motor de criaturas y bestiario.
2. `src/engines/idle` — Motor de actividades Idle.
3. `src/engines/exploration` — Motor de exploración y captura.
4. `src/engines/sanctuary` — Motor de santuario y cuidado.
5. `src/engines/incubation` — Motor de huevos e incubación.
6. `src/engines/inventory` — Motor de inventario y equipamiento.
7. `src/engines/expeditions` — Motor de expediciones y desafíos.
8. `src/engines/research` — Motor de investigación y fabricación.
9. `src/engines/social` — Sistema multijugador y social.

## 5. Preparación para multijugador futuro

- Todas las entidades sincronizables extienden `SyncMetadata` (`schemaVersion`, `updatedAt`, `ownerId`).
- La persistencia pasa por la interfaz `StorageAdapter`, lo que permite reemplazar o complementar `LocalStorageAdapter` con un backend remoto (por ejemplo, Supabase) en una fase futura sin reescribir la UI ni la lógica de negocio.
- `AuthSession` y `SyncEnvelope<T>` preparan el contrato de identidad y sincronización de estado.

## 6. Estado actual

- **Fase 1 (Cimientos):** Validada y completada.
- **Fase 2 (Motor de Criaturas y Bestiario):** Validada y completada.
- **Fase 3 (Exploración, Rastreo y Captura):** Validada y completada.
- **Fase 4 (Santuario, Cuidado y Bienestar):** Validada y completada.
- **Fase 5 (Motor Idle y Sistema de Actividades):** Validada y auditada.
- **Fase 6 (Sistema de Huevos e Incubación):** Validada y auditada.
- **Fase 7 (Inventario, Equipamiento y Progresión del Jugador):** Validada y auditada.
- **Fase 8 (Expediciones, Equipos de Criaturas y Mazmorras):** Validada y auditada (sinergias completas + idempotencia total de recompensas).
- **Fase 9.1 (Conexión Real de Supabase, Auth y Sincronización):** Conectada al proyecto real `MAGIZOOLOGIST` (`zcrtlromulqzsizxtguz`, `eu-central-1`). Incluye `@supabase/supabase-js`, cliente singleton (`supabaseClient.ts`), servicio modular (`cloudSyncService.ts`), store `useAuthStore.ts`, UI de registro/login/recuperación en `/perfil`, sincronización explícita local → nube (`public.creatures` + `player_module_states`) y autoridad temporal real mediante `get_server_time()`. Pendiente de validación con cuentas de usuario reales.
- **Fase 9.2 (Sistema Social Real y Cooperación Multijugador):** Completada en infraestructura y UI. Desplegadas en Supabase las migraciones `0002`, `0003` y `0004` (`coop_invitations`, `coop_expedition_runs`, `coop_expedition_claims`, `coop_run_participants`, `coop_run_votes` con RLS y 14 RPCs `SECURITY DEFINER` + `execute_creature_trade`). Conectados amigos, visitas de solo lectura, grupos (2–4), notificaciones, reservas atómicas de criaturas (1–5 por jugador), decisiones compartidas de las 3 etapas de *Bóveda del Musgo Profundo* y reclamaciones individuales idempotentes con recuperación local en `/social`. Pendiente validación interactiva con 2–4 cuentas reales.
- **Alineación Documento Maestro v1.0 — Bloques A–G (completados a nivel de reglas, contratos, motores y catálogos):**
  - **Bloque A:** 16 invariantes en `gameRules.ts` (`SCHEMA_VERSION: 2`), 8 departamentos definitivos (`EXPEDITIONS` y `PROCESSING` sustituyen a `TRACKING` y `CARE`), sinergias sin personalidad/comportamiento, bonificaciones actualizadas y campos de `NaturalAbility` (`geneticRarity`, `potential`).
  - **Bloque B:** Alimentación automatizable por hábitat (`feedingEngine.ts`), retirados bienestar/felicidad/afinidad e interacciones afectivas de `SanctuaryPage.tsx` y `CreatureCareModal.tsx`.
  - **Bloque C:** Incubación simplificada (`possibleSpeciesIds`, `isTradeable: false`, sin condiciones ambientales complejas).
  - **Bloque D:** Moneda principal (`currency`), calidades, separación lógica de almacenes (`departamento`/`mochila`/`temporal`), `PROCESSING` con recetas de *Procesamiento* y *Fabricación* (`recipesCatalog.ts`, `craftRecipe()` en `useInventoryStore.ts`).
  - **Bloque E:** Nivel general, títulos exclusivos de eventos (máx. 1 equipado) y especializaciones reconfigurables con moneda (`titlesAndSpecializations.ts`, `player.ts`).
  - **Bloque F:** 4 misiones semanales (sin diarias), logros permanentes y eventos temáticos (`weeklyAndAchievements.ts`).
  - **Bloque G:** Contratos preparados para Gremios (máx. 30 jugadores, 4 rangos, sin guerras), Mercado público e intercambio directo objetos+moneda (`social.ts`).
- **Pendiente de UI/backend dedicado:** pantallas completas para Mercado/Gremios/Eventos/Misiones semanales, migración SQL adicional para Gremios/Mercado y pruebas interactivas con 2–4 cuentas reales en Supabase.
- **Fase 10 y posteriores:** No iniciadas.
