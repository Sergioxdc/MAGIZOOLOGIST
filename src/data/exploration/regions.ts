import type { WorldRegion } from '@/core/types';

/**
 * Las 6 regiones principales de MAGIZOOLOGIST.
 * - Bosque de los Susurros: completamente implementada en Fase 3.
 * - Las otras 5: registradas y preparadas para futuras ampliaciones.
 */
export const WORLD_REGIONS: readonly WorldRegion[] = [
  {
    id: 'bosque-susurros',
    name: 'Bosque de los Susurros',
    subtitle: 'Arboledas antiguas, linternas y claro musgoso',
    description:
      'Un bosque ancestral donde la luz se filtra entre copas interminables. Sus claros tranquilos y grutas cubiertas de musgo albergan criaturas curiosas, tímidos espíritus vegetales y vigías nocturnos.',
    difficultyLabel: 'Inicial',
    accentColor: '#57d6c0',
    gradientBg: 'linear-gradient(135deg, #102a27 0%, #1d3c2e 55%, #0c1918 100%)',
    illustrationSrc: `${import.meta.env.BASE_URL}assets/exploration-backdrop.jpg`,
    isImplemented: true,
    isUnlockedByDefault: true,
    potentialSpeciesIds: ['brillin', 'ramafiel', 'velumbrio', 'rocadraco', 'lunacorno'],
    resourceHints: ['Musgo rúnico', 'Corteza plateada', 'Bayas del alba', 'Rocío bioluminiscente'],
    specialPlaceHint: 'Gruta Musgosa y el santuario sumergido del Lago Escondido.',
    nestHint: 'Se han avistado nidos entre las raíces huecas y aleros cubiertos de líquenes.',
    explorationCondition: 'Clima templado y senderos estables durante todo el ciclo.',
  },
  {
    id: 'pantanos-bruma',
    name: 'Pantanos de Bruma',
    subtitle: 'Humedales silenciosos y niebla persistente',
    description:
      'Laberintos de agua mansa y sauces caídos envueltos en neblinas perpetuas. Solo los magizoologistas pacientes logran distinguir las luces falsas de los rastros reales.',
    difficultyLabel: 'Intermedio',
    accentColor: '#6dd1b0',
    gradientBg: 'linear-gradient(135deg, #112423 0%, #243b36 55%, #0d1617 100%)',
    isImplemented: false,
    isUnlockedByDefault: false,
    unlockRequirement: {
      label: 'Investigar 3 pistas en el Bosque de los Susurros',
      requiredCluesInvestigated: 3,
      requiresFutureResearch: false,
    },
    potentialSpeciesIds: ['ramafiel', 'velumbrio'],
    resourceHints: ['Lirio brumoso', 'Turba aromática', 'Resina sombría'],
    specialPlaceHint: 'Pasarela sumergida de los antiguos observadores.',
    nestHint: 'Nidos flotantes anclados a juncos trenzados.',
    explorationCondition: 'Baja visibilidad; requiere orientación y atención constante.',
  },
  {
    id: 'montanas-trueno',
    name: 'Montañas del Trueno',
    subtitle: 'Riscos escarpados y vientos resonantes',
    description:
      'Cordilleras de piedra oscura donde el eco de los vientos retumba entre gargantas profundas. Territorio predilecto de especies robustas y escaladoras.',
    difficultyLabel: 'Desafiante',
    accentColor: '#f2b866',
    gradientBg: 'linear-gradient(135deg, #1e2433 0%, #3a3444 55%, #12151e 100%)',
    isImplemented: false,
    isUnlockedByDefault: false,
    unlockRequirement: {
      label: 'Descubrir las 5 zonas del Bosque de los Susurros',
      requiredZonesDiscovered: 5,
      requiresFutureResearch: true,
    },
    potentialSpeciesIds: ['rocadraco', 'velumbrio'],
    resourceHints: ['Pizarra resonante', 'Ámbar de altura', 'Líquen alpino'],
    specialPlaceHint: 'Atalaya partida por el viento antiguo.',
    nestHint: 'Cavidades protegidas bajo cornisas de roca viva.',
    explorationCondition: 'Ráfagas intensas y senderos de montaña.',
  },
  {
    id: 'valle-nieves',
    name: 'Valle de las Nieves Eternas',
    subtitle: 'Glaciares silenciosos y auroras boreales',
    description:
      'Una cuenca serena cubierta por nieve perpetua donde la luz estelar se refleja en cuevas de hielo cristalino.',
    difficultyLabel: 'Avanzado',
    accentColor: '#8ad8ff',
    gradientBg: 'linear-gradient(135deg, #122436 0%, #24405c 55%, #0c1724 100%)',
    isImplemented: false,
    isUnlockedByDefault: false,
    unlockRequirement: {
      label: 'Requerirá avances de Investigación (próximas fases)',
      requiresFutureResearch: true,
    },
    potentialSpeciesIds: ['lunacorno', 'velumbrio'],
    resourceHints: ['Escarcha eterna', 'Cristal lunar', 'Corteza invernal'],
    specialPlaceHint: 'Catedral de hielo bajo la aurora.',
    nestHint: 'Madrigueras resguardadas en cámaras termales ocultas.',
    explorationCondition: 'Frío extremo; exigirá preparación especial.',
  },
  {
    id: 'ruinas-eldoria',
    name: 'Ruinas de Eldoria',
    subtitle: 'Cúpulas olvidadas y runas dormidas',
    description:
      'Los vestigios de una civilización dedicada a estudiar la magia natural. Sus corredores sellados guardan ecos arcanos y mecanismos ancestrales.',
    difficultyLabel: 'Experto',
    accentColor: '#c99dff',
    gradientBg: 'linear-gradient(135deg, #1c1830 0%, #372a52 55%, #100d1c 100%)',
    isImplemented: false,
    isUnlockedByDefault: false,
    unlockRequirement: {
      label: 'Requerirá Cartografía Avanzada e Investigación',
      requiresFutureResearch: true,
    },
    potentialSpeciesIds: ['lunacorno', 'velumbrio', 'rocadraco'],
    resourceHints: ['Polvo rúnico', 'Fragmento de obelisco', 'Esencia astral'],
    specialPlaceHint: 'Salón del Astrolabio roto.',
    nestHint: 'Nidos antiguos entre pedestales cubiertos de hiedra.',
    explorationCondition: 'Presencia mágica intensa y mecanismos delicados.',
  },
  {
    id: 'costa-mareas',
    name: 'Costa de las Mareas Mágicas',
    subtitle: 'Acantilados luminosos y calas ocultas',
    description:
      'Una franja costera donde las mareas cambian de tono al anochecer, revelando grutas marinas y fósiles brillantes por tiempo limitado.',
    difficultyLabel: 'Experto',
    accentColor: '#66f0e0',
    gradientBg: 'linear-gradient(135deg, #0d2630 0%, #1a4d5c 55%, #09171e 100%)',
    isImplemented: false,
    isUnlockedByDefault: false,
    unlockRequirement: {
      label: 'Requerirá permisos de exploración costera (próximas fases)',
      requiresFutureResearch: true,
    },
    potentialSpeciesIds: ['brillin', 'lunacorno'],
    resourceHints: ['Perla de marea', 'Sal luminiscente', 'Alga de cristal'],
    specialPlaceHint: 'Arco de coral que emerge con marea baja.',
    nestHint: 'Grietas templadas en los acantilados de piedra blanca.',
    explorationCondition: 'Ventanas de acceso dependientes de la marea.',
  },
];

export function getRegionById(regionId: string): WorldRegion | undefined {
  return WORLD_REGIONS.find((region) => region.id === regionId);
}
