import type { IdleActivityDefinition, IdleQueueDepartmentId } from '@/core/types';

/**
 * Catálogo funcional de actividades para los 7 departamentos Idle convencionales (Fase 5).
 * INCUBATION queda explícitamente fuera de este catálogo por diseño.
 */
export const IDLE_ACTIVITIES_CATALOG: readonly IdleActivityDefinition[] = [
  // EXPLORATION
  {
    id: 'act-exp-bosque',
    departmentId: 'EXPLORATION',
    name: 'Explorar zonas del bosque',
    description: 'Recorre los claros cercanos en busca de senderos tranquilos y hallazgos menores.',
    baseDurationSeconds: 20,
    minCreatures: 1,
    maxCreatures: 2,
    primaryCharacteristics: ['velocidad', 'percepcion'],
    preferredAbilityTags: ['deteccion', 'escalada'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 25 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 40 },
      { kind: 'recurso', label: 'Corteza plateada', quantity: 4 },
    ],
  },
  {
    id: 'act-exp-recursos',
    departmentId: 'EXPLORATION',
    name: 'Buscar recursos',
    description: 'Recolecta materiales sueltos y pequeños minerales entre raíces y arroyos.',
    baseDurationSeconds: 35,
    minCreatures: 1,
    maxCreatures: 3,
    primaryCharacteristics: ['fuerza', 'resistencia'],
    preferredAbilityTags: ['materiales', 'escalada'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 32 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 50 },
      { kind: 'material', label: 'Fragmento de pizarra', quantity: 6 },
    ],
  },
  {
    id: 'act-exp-lugares',
    departmentId: 'EXPLORATION',
    name: 'Investigar lugares desconocidos',
    description: 'Reconocimiento cauteloso de recovecos antiguos y ruinas cubiertas de musgo.',
    baseDurationSeconds: 60,
    minCreatures: 1,
    maxCreatures: 3,
    primaryCharacteristics: ['percepcion', 'inteligencia'],
    preferredAbilityTags: ['mecanismos', 'deteccion'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 48 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 70 },
      { kind: 'conocimiento', label: 'Notas de campo', quantity: 3 },
    ],
  },

  // EXPEDITIONS (reemplaza el antiguo departamento eliminado TRACKING)
  {
    id: 'act-exd-reconocimiento',
    departmentId: 'EXPEDITIONS',
    name: 'Reconocimiento de ruta',
    description: 'Evalúa senderos y condiciones antes de organizar expediciones mayores.',
    baseDurationSeconds: 30,
    minCreatures: 1,
    maxCreatures: 3,
    primaryCharacteristics: ['percepcion', 'velocidad'],
    preferredAbilityTags: ['deteccion', 'escalada'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 32 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 50 },
      { kind: 'conocimiento', label: 'Mapa de ruta', quantity: 2 },
    ],
  },
  {
    id: 'act-exd-suministros',
    departmentId: 'EXPEDITIONS',
    name: 'Incursión de suministros',
    description: 'Expedición breve en equipo para recuperar materiales y preparativos.',
    baseDurationSeconds: 50,
    minCreatures: 1,
    maxCreatures: 5,
    primaryCharacteristics: ['resistencia', 'fuerza'],
    preferredAbilityTags: ['materiales', 'resistencia_ambiental'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 44 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 65 },
      { kind: 'material', label: 'Fragmento de pizarra', quantity: 5 },
    ],
  },

  // MAGIZOOLOGY
  {
    id: 'act-mag-observar',
    departmentId: 'MAGIZOOLOGY',
    name: 'Observar especies',
    description: 'Estudio discreto de hábitos diarios y preferencias ambientales.',
    baseDurationSeconds: 25,
    minCreatures: 1,
    maxCreatures: 2,
    primaryCharacteristics: ['inteligencia', 'percepcion'],
    preferredAbilityTags: ['ambiente', 'presencia_magica'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 30 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 48 },
      { kind: 'conocimiento', label: 'Apuntes de etología', quantity: 3 },
    ],
  },
  {
    id: 'act-mag-comportamiento',
    departmentId: 'MAGIZOOLOGY',
    name: 'Estudiar comportamientos',
    description: 'Registra cómo interactúan las criaturas ante estímulos tranquilos del entorno.',
    baseDurationSeconds: 45,
    minCreatures: 1,
    maxCreatures: 3,
    primaryCharacteristics: ['inteligencia', 'afinidadMagica'],
    preferredAbilityTags: ['ambiente', 'deteccion'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 42 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 62 },
      { kind: 'conocimiento', label: 'Registro conductual', quantity: 4 },
    ],
  },

  // BOTANY
  {
    id: 'act-bot-plantas',
    departmentId: 'BOTANY',
    name: 'Recolectar plantas',
    description: 'Recoge hojas frescas y musgo rúnico respetando el equilibrio natural.',
    baseDurationSeconds: 18,
    minCreatures: 1,
    maxCreatures: 2,
    primaryCharacteristics: ['resistencia', 'percepcion'],
    preferredAbilityTags: ['materiales'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 22 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 35 },
      { kind: 'ingrediente', label: 'Musgo rúnico', quantity: 5 },
    ],
  },
  {
    id: 'act-bot-semillas',
    departmentId: 'BOTANY',
    name: 'Buscar semillas',
    description: 'Localiza brotes maduros y semillas doradas para futuros cultivos del herbolario.',
    baseDurationSeconds: 32,
    minCreatures: 1,
    maxCreatures: 2,
    primaryCharacteristics: ['velocidad', 'percepcion'],
    preferredAbilityTags: ['materiales', 'deteccion'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 30 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 46 },
      { kind: 'ingrediente', label: 'Semilla dorada', quantity: 4 },
    ],
  },
  {
    id: 'act-bot-hongos',
    departmentId: 'BOTANY',
    name: 'Estudiar hongos',
    description: 'Inspecciona variedades suaves de sombra en zonas húmedas.',
    baseDurationSeconds: 48,
    minCreatures: 1,
    maxCreatures: 2,
    primaryCharacteristics: ['inteligencia', 'resistencia'],
    preferredAbilityTags: ['materiales', 'resistencia_ambiental'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 38 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 58 },
      { kind: 'ingrediente', label: 'Hongo de sombra', quantity: 5 },
    ],
  },

  // ALCHEMY
  {
    id: 'act-alc-mezclas',
    departmentId: 'ALCHEMY',
    name: 'Preparar mezclas',
    description: 'Combina esencias suaves y extractos botánicos en proporciones equilibradas.',
    baseDurationSeconds: 28,
    minCreatures: 1,
    maxCreatures: 2,
    primaryCharacteristics: ['inteligencia', 'afinidadMagica'],
    preferredAbilityTags: ['mecanismos', 'presencia_magica'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 30 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 45 },
      { kind: 'ingrediente', label: 'Esencia suave', quantity: 3 },
    ],
  },
  {
    id: 'act-alc-procesar',
    departmentId: 'ALCHEMY',
    name: 'Procesar ingredientes',
    description: 'Muele, destila y ordena materiales recolectados para uso futuro.',
    baseDurationSeconds: 44,
    minCreatures: 1,
    maxCreatures: 2,
    primaryCharacteristics: ['fuerza', 'inteligencia'],
    preferredAbilityTags: ['materiales'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 36 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 54 },
      { kind: 'material', label: 'Polvo de musgo', quantity: 5 },
    ],
  },

  // PROCESSING (Procesamiento y Fabricación — reemplaza el antiguo departamento CARE)
  {
    id: 'act-proc-refinar',
    departmentId: 'PROCESSING',
    name: 'Procesar materias primas',
    description: 'Estación de procesamiento: transforma recursos recolectados en materiales refinados.',
    baseDurationSeconds: 26,
    minCreatures: 1,
    maxCreatures: 2,
    primaryCharacteristics: ['fuerza', 'resistencia'],
    preferredAbilityTags: ['materiales'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 28 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 42 },
      { kind: 'material', label: 'Corteza plateada', quantity: 4 },
    ],
  },
  {
    id: 'act-proc-fabricar',
    departmentId: 'PROCESSING',
    name: 'Fabricar suministros',
    description: 'Estación de fabricación: elabora herramientas y consumibles de apoyo para actividades.',
    baseDurationSeconds: 46,
    minCreatures: 1,
    maxCreatures: 2,
    primaryCharacteristics: ['inteligencia', 'resistencia'],
    preferredAbilityTags: ['mecanismos', 'materiales'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 40 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 58 },
      { kind: 'material', label: 'Esencia suave', quantity: 3 },
    ],
  },

  // RESEARCH
  {
    id: 'act-res-especies',
    departmentId: 'RESEARCH',
    name: 'Investigar especies',
    description: 'Sistematiza observaciones de campo para ampliar el conocimiento del códice.',
    baseDurationSeconds: 30,
    minCreatures: 1,
    maxCreatures: 2,
    primaryCharacteristics: ['inteligencia', 'percepcion'],
    preferredAbilityTags: ['deteccion', 'presencia_magica'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 34 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 50 },
      { kind: 'conocimiento', label: 'Saber del códice', quantity: 4 },
    ],
  },
  {
    id: 'act-res-pistas',
    departmentId: 'RESEARCH',
    name: 'Analizar pistas',
    description: 'Conecta rastros, huellas y muestras recogidas durante las exploraciones.',
    baseDurationSeconds: 52,
    minCreatures: 1,
    maxCreatures: 3,
    primaryCharacteristics: ['inteligencia', 'afinidadMagica'],
    preferredAbilityTags: ['rastreo', 'mecanismos'],
    baseRewards: [
      { kind: 'xp_jugador', label: 'XP de jugador', quantity: 46 },
      { kind: 'xp_criatura', label: 'XP de criatura', quantity: 66 },
      { kind: 'conocimiento', label: 'Hipótesis de campo', quantity: 5 },
    ],
  },
];

export function getActivityDefinitionById(
  activityId: string
): IdleActivityDefinition | undefined {
  return IDLE_ACTIVITIES_CATALOG.find((item) => item.id === activityId);
}

export function getActivitiesByDepartment(
  departmentId: IdleQueueDepartmentId
): IdleActivityDefinition[] {
  return IDLE_ACTIVITIES_CATALOG.filter((item) => item.departmentId === departmentId);
}
