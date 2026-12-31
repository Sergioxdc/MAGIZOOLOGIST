import type { SanctuaryFacility } from '@/core/types';

/**
 * Las 7 instalaciones registradas del santuario.
 * Las incubadoras quedan explícitamente preparadas para la futura fase independiente
 * de Huevos e Incubación (sin temporizadores todavía).
 */
export function createInitialFacilities(): SanctuaryFacility[] {
  return [
    {
      id: 'enfermeria',
      name: 'Enfermería',
      description: 'Espacio tranquilo para recuperar salud y atender criaturas indispuestas.',
      level: 1,
      statusLabel: 'Preparada',
      note: 'Complementará las revisiones de salud del santuario.',
    },
    {
      id: 'incubadoras',
      name: 'Incubadoras',
      description: 'Nidos rúnicos reservados para huevos mágicos.',
      level: 1,
      statusLabel: 'Activa (Fase 6)',
      note: 'Funciona de forma independiente a las colas Idle.',
    },
    {
      id: 'laboratorio',
      name: 'Laboratorio',
      description: 'Mesa de estudio y preparados alquímicos del magizoologista.',
      level: 1,
      statusLabel: 'Planificada',
      note: 'Conectará con los departamentos de Alquimia e Investigación.',
    },
    {
      id: 'herbolario',
      name: 'Herbolario',
      description: 'Invernadero de flora mágica y producción de alimentos naturales.',
      level: 1,
      statusLabel: 'Planificada',
      note: 'Conectará con el departamento de Botánica.',
    },
    {
      id: 'almacen',
      name: 'Almacén',
      description: 'Resguardo organizado de recursos, materiales y útiles del santuario.',
      level: 1,
      statusLabel: 'Planificada',
      note: 'Se ampliará junto al futuro Motor de Inventario.',
    },
    {
      id: 'entrenamiento',
      name: 'Zona de entrenamiento',
      description: 'Espacio abierto para estimular habilidades naturales y agilidad.',
      level: 1,
      statusLabel: 'Planificada',
      note: 'Orientada a características y especialidades, sin clases de combate.',
    },
    {
      id: 'recintos_especiales',
      name: 'Recintos especiales',
      description: 'Hábitats de alta singularidad para futuras especies poco comunes o secretas.',
      level: 1,
      statusLabel: 'Bloqueada',
      note: 'Se desbloqueará mediante mejoras progresivas del santuario.',
    },
  ];
}
