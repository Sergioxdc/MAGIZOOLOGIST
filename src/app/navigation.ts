import type { ComponentType, SVGProps } from 'react';
import {
  Backpack,
  Compass,
  FlaskConical,
  Home,
  Map,
  Shield,
  UserRound,
  Users,
} from 'lucide-react';
import {
  BestiaryIcon,
  LanternIdleIcon,
  SanctuaryArchIcon,
} from '@/components/icons/MagizoologistIcons';

export interface NavSectionItem {
  id: string;
  label: string;
  shortLabel: string;
  path: string;
  subtitle: string;
  group: 'principal' | 'mundo' | 'gestion';
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  showInMobileBar?: boolean;
}

/**
 * Fuente única de verdad para la navegación principal de MAGIZOOLOGIST.
 * Incluye las 10 secciones requeridas en la Fase 1.
 */
export const NAV_SECTIONS: readonly NavSectionItem[] = [
  {
    id: 'inicio',
    label: 'Inicio',
    shortLabel: 'Inicio',
    path: '/',
    subtitle: 'Mirador del Magizoologista',
    group: 'principal',
    icon: Home,
    showInMobileBar: true,
  },
  {
    id: 'santuario',
    label: 'Santuario',
    shortLabel: 'Santuario',
    path: '/santuario',
    subtitle: 'Refugio e incubación independiente',
    group: 'principal',
    icon: SanctuaryArchIcon,
    showInMobileBar: true,
  },
  {
    id: 'criaturas',
    label: 'Criaturas',
    shortLabel: 'Bestiario',
    path: '/criaturas',
    subtitle: 'Códice, colección y sinergias',
    group: 'principal',
    icon: BestiaryIcon,
    showInMobileBar: true,
  },
  {
    id: 'exploracion',
    label: 'Exploración',
    shortLabel: 'Explorar',
    path: '/exploracion',
    subtitle: 'Regiones ilustradas y descubrimientos',
    group: 'mundo',
    icon: Map,
    showInMobileBar: true,
  },
  {
    id: 'actividades',
    label: 'Actividades',
    shortLabel: 'Idle',
    path: '/actividades',
    subtitle: 'Colas simultáneas y progreso offline (8h)',
    group: 'mundo',
    icon: LanternIdleIcon,
  },
  {
    id: 'expediciones',
    label: 'Expediciones',
    shortLabel: 'Expediciones',
    path: '/expediciones',
    subtitle: 'Desafíos para equipos de hasta 5 criaturas',
    group: 'mundo',
    icon: Compass,
  },
  {
    id: 'inventario',
    label: 'Inventario',
    shortLabel: 'Inventario',
    path: '/inventario',
    subtitle: 'Recursos, materiales y reliquias',
    group: 'gestion',
    icon: Backpack,
  },
  {
    id: 'equipamiento',
    label: 'Equipamiento',
    shortLabel: 'Equipo',
    path: '/equipamiento',
    subtitle: 'Indumentaria exclusiva del jugador',
    group: 'gestion',
    icon: Shield,
  },
  {
    id: 'investigacion',
    label: 'Investigación',
    shortLabel: 'Estudio',
    path: '/investigacion',
    subtitle: 'Conocimiento del códice y fabricación',
    group: 'gestion',
    icon: FlaskConical,
  },
  {
    id: 'social',
    label: 'Social',
    shortLabel: 'Social',
    path: '/social',
    subtitle: 'Amigos, visitas de santuario y grupos cooperativos',
    group: 'gestion',
    icon: Users,
  },
  {
    id: 'perfil',
    label: 'Cuenta y Perfil',
    shortLabel: 'Cuenta',
    path: '/perfil',
    subtitle: 'Iniciar sesión, progreso y guardado en la nube',
    group: 'gestion',
    icon: UserRound,
  },
];

export const NAV_GROUPS: readonly { id: NavSectionItem['group']; label: string }[] = [
  { id: 'principal', label: 'Refugio' },
  { id: 'mundo', label: 'Mundo Exterior' },
  { id: 'gestion', label: 'Códice y Gestión' },
];
