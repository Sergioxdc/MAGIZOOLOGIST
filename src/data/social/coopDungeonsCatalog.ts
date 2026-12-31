import { GAME_RULES } from '@/core/constants/gameRules';
import type { CooperativeDungeonDefinition } from '@/core/types';

/**
 * Primera mazmorra cooperativa por etapas de MAGIZOOLOGIST (Fase 9).
 * - Diseñada para 2–4 jugadores (hasta 5 criaturas por jugador: 10, 15 o 20 en total).
 * - Sin elementos elementales ni roles fijos de combate.
 * - Cada etapa plantea una decisión cooperativa real con requisitos distintos.
 */
export const COOP_DUNGEONS_CATALOG: readonly CooperativeDungeonDefinition[] = [
  {
    id: 'dung-boveda-musgo',
    name: 'Bóveda del Musgo Profundo',
    regionId: 'bosque-susurros',
    description:
      'Una cámara subterránea de tres etapas bajo la Gruta Musgosa donde las decisiones conjuntas del grupo determinan los descubrimientos y recompensas.',
    minPlayers: 2,
    maxPlayers: 4,
    maxCreaturesPerPlayer: GAME_RULES.MAX_TEAM_SIZE,
    stages: [
      {
        id: 'st-boveda-1',
        order: 1,
        name: 'Umbral Sellado por Raíces',
        narrative:
          'Una compuerta de piedra antigua cubierta de musgo grueso bloquea el descenso. El grupo debe decidir cómo abrir paso.',
        options: [
          {
            id: 'opt-fuerza',
            label: 'Despejar los bloques caídos',
            description: 'Aprovechar la fuerza y resistencia del equipo para mover la piedra sin dañar la bóveda.',
            requiredCharacteristics: ['fuerza', 'resistencia'],
            preferredAbilityTags: ['escalada', 'resistencia_ambiental'],
            difficultyScore: 0.45,
            rewardMultiplier: 1.0,
          },
          {
            id: 'opt-mecanismo',
            label: 'Examinar el mecanismo oculto',
            description: 'Buscar palancas y sellos entre las raíces mediante percepción e inteligencia.',
            requiredCharacteristics: ['percepcion', 'inteligencia'],
            preferredAbilityTags: ['mecanismos', 'deteccion'],
            difficultyScore: 0.5,
            rewardMultiplier: 1.15,
          },
        ],
      },
      {
        id: 'st-boveda-2',
        order: 2,
        name: 'Galería de los Ecos Silenciosos',
        narrative:
          'El aire se vuelve húmedo y varios senderos se bifurcan en la penumbra. Un movimiento sutil resuena en la distancia.',
        options: [
          {
            id: 'opt-rastreo',
            label: 'Seguir el rastro más reciente',
            description: 'Orientarse en silencio gracias a la percepción y velocidad del grupo.',
            requiredCharacteristics: ['percepcion', 'velocidad'],
            preferredAbilityTags: ['rastreo', 'deteccion'],
            difficultyScore: 0.55,
            rewardMultiplier: 1.1,
          },
          {
            id: 'opt-calma',
            label: 'Estabilizar el entorno con calma',
            description: 'Mantener un paso sereno para no sobresaltar a las criaturas de la galería.',
            requiredCharacteristics: ['inteligencia', 'resistencia'],
            preferredAbilityTags: ['ambiente', 'materiales'],
            difficultyScore: 0.5,
            rewardMultiplier: 1.08,
          },
        ],
      },
      {
        id: 'st-boveda-3',
        order: 3,
        name: 'Cámara del Espejo Antiguo',
        narrative:
          'En el corazón de la bóveda reposa un estanque cristalino rodeado de inscripciones que vibran con energía arcana.',
        options: [
          {
            id: 'opt-armonia',
            label: 'Sintonizar la resonancia del estanque',
            description: 'Estudiar cuidadosamente la anomalía mágica para desbloquear descubrimientos raros.',
            requiredCharacteristics: ['afinidadMagica', 'inteligencia'],
            preferredAbilityTags: ['presencia_magica', 'mecanismos'],
            difficultyScore: 0.65,
            rewardMultiplier: 1.25,
          },
          {
            id: 'opt-recoleccion',
            label: 'Documentar y recolectar muestras',
            description: 'Registrar los hallazgos con seguridad y asegurar las recompensas del grupo.',
            requiredCharacteristics: ['percepcion', 'resistencia'],
            preferredAbilityTags: ['materiales', 'deteccion'],
            difficultyScore: 0.52,
            rewardMultiplier: 1.05,
          },
        ],
      },
    ],
  },
];
