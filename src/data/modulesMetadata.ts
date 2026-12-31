import { GAME_RULES } from '@/core/constants/gameRules';
import type { PlayerEquipmentSlot } from '@/core/types';

export interface DesignPillar {
  id: string;
  title: string;
  value: string;
  detail: string;
}

export const DEFINITIVE_DESIGN_PILLARS: readonly DesignPillar[] = [
  {
    id: 'team-size',
    title: 'Equipos',
    value: `Hasta ${GAME_RULES.MAX_TEAM_SIZE} criaturas`,
    detail: 'Sinergias basadas en características, especialidades y compatibilidades entre especies.',
  },
  {
    id: 'variocolor',
    title: 'Variocolor',
    value: `×${GAME_RULES.VARIOCOLOR_MULTIPLIER} rendimiento`,
    detail: 'Apariencia especial y características y rendimiento en trabajos duplicados.',
  },
  {
    id: 'equipment',
    title: 'Equipamiento',
    value: 'Solo el jugador',
    detail: 'Las criaturas nunca equipan objetos; todo el equipo pertenece al magizoologista.',
  },
  {
    id: 'no-elements',
    title: 'Sin elementos ni clases',
    value: 'Libertad natural',
    detail: 'No existen ventajas elementales ni roles fijos de combate.',
  },
  {
    id: 'offline-cap',
    title: 'Progreso sin conexión',
    value: `${GAME_RULES.MAX_OFFLINE_PROGRESS_HOURS} h iniciales`,
    detail: 'Actividades Idle simultáneas con incubación de huevos totalmente independiente.',
  },
  {
    id: 'free-model',
    title: 'Modelo gratuito',
    value: 'Sin micropagos',
    detail: 'Experiencia completa sin mecánicas pay-to-win ni monetización invasiva.',
  },
];

export interface EquipmentSlotMeta {
  slot: PlayerEquipmentSlot;
  label: string;
  description: string;
}

export const PLAYER_EQUIPMENT_SLOTS: readonly EquipmentSlotMeta[] = [
  {
    slot: 'amuleto',
    label: 'Amuleto',
    description: 'Talismanes y colgantes que potencian descubrimientos, afinidad y suerte variocolor.',
  },
  {
    slot: 'cabeza',
    label: 'Cabeza',
    description: 'Sombreros y visores de campo preparados para largas travesías.',
  },
  {
    slot: 'cuerpo',
    label: 'Cuerpo',
    description: 'Atuendos y capas del magizoologista para diferentes biomas.',
  },
  {
    slot: 'manos',
    label: 'Manos',
    description: 'Guantes de captura y manejo delicado de muestras y criaturas.',
  },
  {
    slot: 'accesorio',
    label: 'Accesorio',
    description: 'Brújulas, lupas y diarios de campo para estudio e investigación.',
  },
  {
    slot: 'herramienta',
    label: 'Herramienta',
    description: 'Catalejos, kits de análisis y útiles profesionales del explorador.',
  },
  {
    slot: 'mochila',
    label: 'Mochila',
    description: 'Equipaje encantado que amplía la capacidad total del inventario.',
  },
  {
    slot: 'calzado',
    label: 'Calzado',
    description: 'Botas preparadas para bosques húmedos, raíces y pasos escarpados.',
  },
];
