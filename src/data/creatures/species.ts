import type { CreatureSpecies } from '@/core/types';

/**
 * Las 5 especies originales iniciales de MAGIZOOLOGIST (Fase 2).
 * Sin elementos elementales ni clases o roles fijos de combate.
 */
export const INITIAL_SPECIES: readonly CreatureSpecies[] = [
  {
    id: 'brillin',
    codexNumber: 1,
    name: 'Brillín',
    title: 'Buscador de Destellos',
    rarity: 'comun',
    habitatLabel: 'Claros crepusculares y senderos de linternas',
    description:
      'Una criatura diminuta e incansablemente curiosa. Se siente atraída por cualquier objeto luminoso, moneda reluciente o fragmento de cristal escondido entre la maleza.',
    variocolorNote:
      'Su pelaje irradia tonos turquesa-violeta y la chispa de su cola adopta un resplandor prismático inconfundible.',
    baseCharacteristics: {
      fuerza: 6,
      resistencia: 7,
      velocidad: 14,
      inteligencia: 11,
      percepcion: 15,
      afinidadMagica: 10,
    },
    growthPerLevel: {
      fuerza: 0.7,
      resistencia: 0.8,
      velocidad: 1.6,
      inteligencia: 1.2,
      percepcion: 1.8,
      afinidadMagica: 1.1,
    },
    naturalAbilities: [
      {
        id: 'ab-brillin-destello',
        name: 'Ojo de Destello',
        description: 'Detecta objetos ocultos, reliquias pequeñas y materiales brillantes a corta distancia.',
        utilityTag: 'deteccion',
      },
      {
        id: 'ab-brillin-recoveco',
        name: 'Husmeo de Recovecos',
        description: 'Explora grietas y espacios estrechos donde suelen esconderse mecanismos o hallazgos.',
        utilityTag: 'mecanismos',
      },
    ],
    specialties: [
      {
        id: 'sp-brillin-busqueda',
        name: 'Búsqueda de objetos',
        description: 'Destaca en tareas de exploración ligera y localización de materiales sueltos.',
      },
      {
        id: 'sp-brillin-atencion',
        name: 'Alerta curiosa',
        description: 'Identifica cambios sutiles en el entorno con gran rapidez.',
      },
    ],
    possiblePersonalities: [
      {
        id: 'per-brillin-inquieta',
        name: 'Inquieta',
        temperament: 'Curiosa y enérgica',
        behavioralNote: 'Salta de rama en rama cuando percibe reflejos o sonidos metálicos.',
      },
      {
        id: 'per-brillin-juguetona',
        name: 'Juguetona',
        temperament: 'Alegre y traviesa',
        behavioralNote: 'Suele regalar guijarros brillantes al cuidador para llamar su atención.',
      },
    ],
    synergyTags: [
      { id: 'tag-curiosa', category: 'comportamiento', label: 'Curiosa' },
      { id: 'tag-deteccion', category: 'especialidad', label: 'Detección' },
      { id: 'tag-agil', category: 'caracteristica', label: 'Agilidad' },
    ],
    compatibilities: [
      {
        speciesId: 'velumbrio',
        affinity: 'armonia',
        reason: 'La curiosidad de Brillín se complementa con la vigilancia silenciosa de Velumbrío.',
      },
      {
        speciesId: 'ramafiel',
        affinity: 'armonia',
        reason: 'Rastrea pequeños tesoros entre la vegetación que Ramafiel conoce con precisión.',
      },
      {
        speciesId: 'rocadraco',
        affinity: 'cautela',
        reason: 'Su exceso de energía suele impacientar al temperamento territorial de Rocadraco.',
      },
    ],
    illustrationSrc: `${import.meta.env.BASE_URL}assets/creatures/brillin.jpg`,
    variocolorFilter: 'hue-rotate(155deg) saturate(1.45) brightness(1.08)',
    variocolorAccent: '#70f5e8',
  },
  {
    id: 'ramafiel',
    codexNumber: 2,
    name: 'Ramafiel',
    title: 'Custodio del Musgo',
    rarity: 'poco_comun',
    habitatLabel: 'Arboledas húmedas y claros de helechos',
    description:
      'Espíritu botánico de movimientos pausados y mirada tímida. Sus astas de roble brotan hojas frescas que reaccionan a la salud de las plantas cercanas.',
    variocolorNote:
      'Su musgo verde se transforma en tonos florales de amatista y oro pálido con motas de polen luminiscente.',
    baseCharacteristics: {
      fuerza: 8,
      resistencia: 13,
      velocidad: 9,
      inteligencia: 13,
      percepcion: 12,
      afinidadMagica: 13,
    },
    growthPerLevel: {
      fuerza: 0.9,
      resistencia: 1.5,
      velocidad: 1.0,
      inteligencia: 1.4,
      percepcion: 1.3,
      afinidadMagica: 1.4,
    },
    naturalAbilities: [
      {
        id: 'ab-ramafiel-flora',
        name: 'Pulso Botánico',
        description: 'Localiza materiales vegetales raros y evalúa el estado de plantas del santuario.',
        utilityTag: 'materiales',
      },
      {
        id: 'ab-ramafiel-calma',
        name: 'Cobijo de Hojas',
        description: 'Reduce la tensión en hábitats compartidos y favorece entornos tranquilos.',
        utilityTag: 'ambiente',
      },
    ],
    specialties: [
      {
        id: 'sp-ramafiel-plantas',
        name: 'Interacción vegetal',
        description: 'Afinidad sobresaliente para recolectar, cuidar y conservar flora mágica.',
      },
      {
        id: 'sp-ramafiel-materiales',
        name: 'Selección de muestras',
        description: 'Distingue con precisión especímenes útiles de brotes inmaduros.',
      },
    ],
    possiblePersonalities: [
      {
        id: 'per-ramafiel-tranquila',
        name: 'Tranquila',
        temperament: 'Apacible y constante',
        behavioralNote: 'Prefiere descansar bajo la llovizna fina mientras sus hojas absorben humedad.',
      },
      {
        id: 'per-ramafiel-reservada',
        name: 'Reservada',
        temperament: 'Tímida y prudente',
        behavioralNote: 'Observa largo rato antes de acercarse a nuevos visitantes o criaturas.',
      },
    ],
    synergyTags: [
      { id: 'tag-botanica', category: 'especialidad', label: 'Botánica' },
      { id: 'tag-calma', category: 'comportamiento', label: 'Serena' },
      { id: 'tag-resistente', category: 'caracteristica', label: 'Resistencia' },
    ],
    compatibilities: [
      {
        speciesId: 'brillin',
        affinity: 'armonia',
        reason: 'Encuentra equilibrio con el entusiasmo explorador de Brillín.',
      },
      {
        speciesId: 'lunacorno',
        affinity: 'armonia',
        reason: 'Ambos comparten una presencia silenciosa que favorece la armonía del santuario.',
      },
      {
        speciesId: 'rocadraco',
        affinity: 'neutral',
        reason: 'Respetan mutuamente su espacio sin interferir en sus rutinas.',
      },
    ],
    illustrationSrc: `${import.meta.env.BASE_URL}assets/creatures/ramafiel.jpg`,
    variocolorFilter: 'hue-rotate(235deg) saturate(1.4) brightness(1.06)',
    variocolorAccent: '#e39bff',
  },
  {
    id: 'velumbrio',
    codexNumber: 3,
    name: 'Velumbrío',
    title: 'Vigía del Crepúsculo',
    rarity: 'rara',
    habitatLabel: 'Ruinas antiguas y bosques nocturnos',
    description:
      'Criatura nocturna de porte silencioso que combina agudeza visual y oído privilegiado. Atraviesa senderos en penumbra sin emitir ruido alguno.',
    variocolorNote:
      'Su plumaje índigo se tiñe de escarcha zafiro y carmesí crepuscular con marcas lunares iridiscentes.',
    baseCharacteristics: {
      fuerza: 10,
      resistencia: 11,
      velocidad: 15,
      inteligencia: 15,
      percepcion: 18,
      afinidadMagica: 13,
    },
    growthPerLevel: {
      fuerza: 1.0,
      resistencia: 1.1,
      velocidad: 1.7,
      inteligencia: 1.6,
      percepcion: 2.0,
      afinidadMagica: 1.4,
    },
    naturalAbilities: [
      {
        id: 'ab-velumbrio-nocturna',
        name: 'Mirada en Penumbra',
        description: 'Percibe rastros, sendas y objetos en lugares oscuros o cubiertos de bruma.',
        utilityTag: 'rastreo',
      },
      {
        id: 'ab-velumbrio-presencia',
        name: 'Eco Silencioso',
        description: 'Detecta presencias mágicas o movimientos ocultos antes de entrar en contacto.',
        utilityTag: 'presencia_magica',
      },
    ],
    specialties: [
      {
        id: 'sp-velumbrio-rastreo',
        name: 'Rastreo nocturno',
        description: 'Excelente localizando huellas recientes y rutas poco transitadas.',
      },
      {
        id: 'sp-velumbrio-vigilancia',
        name: 'Percepción en oscuridad',
        description: 'Aporta claridad y seguridad en ruinas cerradas y expediciones de noche.',
      },
    ],
    possiblePersonalities: [
      {
        id: 'per-velumbrio-silenciosa',
        name: 'Silenciosa',
        temperament: 'Sigilosa y concentrada',
        behavioralNote: 'Rara vez emite sonidos; comunica sus hallazgos inclinando suavemente la cabeza.',
      },
      {
        id: 'per-velumbrio-observadora',
        name: 'Observadora',
        temperament: 'Analítica y paciente',
        behavioralNote: 'Puede permanecer inmóvil durante horas vigilando el perímetro desde un arco de piedra.',
      },
    ],
    synergyTags: [
      { id: 'tag-nocturna', category: 'comportamiento', label: 'Nocturna' },
      { id: 'tag-rastreo', category: 'especialidad', label: 'Rastreo' },
      { id: 'tag-percepcion', category: 'caracteristica', label: 'Percepción' },
    ],
    compatibilities: [
      {
        speciesId: 'brillin',
        affinity: 'armonia',
        reason: 'Coordina búsquedas precisas siguiendo los destellos señalados por Brillín.',
      },
      {
        speciesId: 'lunacorno',
        affinity: 'armonia',
        reason: 'Amplían juntos la detección de rastros sutiles y fenómenos mágicos.',
      },
      {
        speciesId: 'ramafiel',
        affinity: 'neutral',
        reason: 'Mantienen una convivencia serena sin fricciones.',
      },
    ],
    illustrationSrc: `${import.meta.env.BASE_URL}assets/creatures/velumbrio.jpg`,
    variocolorFilter: 'hue-rotate(125deg) saturate(1.5) brightness(1.1)',
    variocolorAccent: '#7fe2ff',
  },
  {
    id: 'rocadraco',
    codexNumber: 4,
    name: 'Rocadraco',
    title: 'Coloso de la Risca',
    rarity: 'epica',
    habitatLabel: 'Riscos brumosos y pasos de montaña',
    description:
      'Reptil compacto acorazado con placas minerales que se confunden con la piedra musgosa. Posee garras formidables para escalar muros verticales y soportar climas ásperos.',
    variocolorNote:
      'Sus placas de pizarra adoptan reflejos de obsidiana dorada y vetas turquesa con brillo metálico.',
    baseCharacteristics: {
      fuerza: 19,
      resistencia: 21,
      velocidad: 10,
      inteligencia: 11,
      percepcion: 12,
      afinidadMagica: 11,
    },
    growthPerLevel: {
      fuerza: 2.1,
      resistencia: 2.3,
      velocidad: 1.0,
      inteligencia: 1.1,
      percepcion: 1.2,
      afinidadMagica: 1.1,
    },
    naturalAbilities: [
      {
        id: 'ab-rocadraco-escalada',
        name: 'Garra de Pizarra',
        description: 'Escala superficies difíciles, paredes escarpadas y ruinas derrumbadas.',
        utilityTag: 'escalada',
      },
      {
        id: 'ab-rocadraco-aguante',
        name: 'Coraza de Granito',
        description: 'Resiste ambientes hostiles, vientos intensos y largos recorridos de montaña.',
        utilityTag: 'resistencia_ambiental',
      },
    ],
    specialties: [
      {
        id: 'sp-rocadraco-terreno',
        name: 'Terrenos difíciles',
        description: 'Abre paso y sostiene tareas exigentes en zonas rocosas o accidentadas.',
      },
      {
        id: 'sp-rocadraco-carga',
        name: 'Manipulación pesada',
        description: 'Mueve bloques, compuertas antiguas y mecanismos de gran peso.',
      },
    ],
    possiblePersonalities: [
      {
        id: 'per-rocadraco-tenaz',
        name: 'Tenaz',
        temperament: 'Firme e incansable',
        behavioralNote: 'No abandona una tarea física hasta haber completado el recorrido o despejado el paso.',
      },
      {
        id: 'per-rocadraco-territorial',
        name: 'Territorial',
        temperament: 'Protector y celoso de su zona',
        behavioralNote: 'Elige una roca alta como atalaya personal dentro de su hábitat.',
      },
    ],
    synergyTags: [
      { id: 'tag-escalada', category: 'especialidad', label: 'Escalada' },
      { id: 'tag-tenaz', category: 'comportamiento', label: 'Tenaz' },
      { id: 'tag-fuerza', category: 'caracteristica', label: 'Fuerza' },
    ],
    compatibilities: [
      {
        speciesId: 'ramafiel',
        affinity: 'neutral',
        reason: 'Acepta el paso pausado de Ramafiel cerca de sus peñascos.',
      },
      {
        speciesId: 'velumbrio',
        affinity: 'armonia',
        reason: 'Asegura el terreno mientras Velumbrío vigila desde las alturas.',
      },
      {
        speciesId: 'brillin',
        affinity: 'cautela',
        reason: 'Las travesuras constantes de Brillín ponen a prueba su paciencia.',
      },
    ],
    illustrationSrc: `${import.meta.env.BASE_URL}assets/creatures/rocadraco.svg`,
    variocolorFilter: 'hue-rotate(190deg) saturate(1.55) brightness(1.08)',
    variocolorAccent: '#f7b267',
  },
  {
    id: 'lunacorno',
    codexNumber: 5,
    name: 'Lunacorno',
    title: 'Heraldo del Espejo Astral',
    rarity: 'legendaria',
    habitatLabel: 'Estanques de plata y arcos ancestrales',
    description:
      'Criatura extraordinaria de pelaje nacarado y crin plateada. Su cuerno cristalino vibra ante la más tenue alteración mágica en decenas de pasos a la redonda.',
    variocolorNote:
      'Su manto irradia un resplandor aurora multicolor y su cuerno cristalino refracta destellos de arcoíris.',
    baseCharacteristics: {
      fuerza: 13,
      resistencia: 16,
      velocidad: 18,
      inteligencia: 21,
      percepcion: 22,
      afinidadMagica: 25,
    },
    growthPerLevel: {
      fuerza: 1.3,
      resistencia: 1.6,
      velocidad: 1.9,
      inteligencia: 2.2,
      percepcion: 2.3,
      afinidadMagica: 2.6,
    },
    naturalAbilities: [
      {
        id: 'ab-lunacorno-presencia',
        name: 'Resonancia Lunar',
        description: 'Percibe presencias mágicas complejas, sellos antiguos y ecos dimensionales.',
        utilityTag: 'presencia_magica',
      },
      {
        id: 'ab-lunacorno-mecanismo',
        name: 'Afinación de Cristal',
        description: 'Detecta y armoniza mecanismos arcanos sensibles sin dañarlos.',
        utilityTag: 'mecanismos',
      },
    ],
    specialties: [
      {
        id: 'sp-lunacorno-magia',
        name: 'Sensibilidad mágica',
        description: 'Referente absoluto en estudio arcano, observación de anomalías y lectura de reliquias.',
      },
      {
        id: 'sp-lunacorno-percepcion',
        name: 'Percepción elevada',
        description: 'Anticipa cambios ambientales y detecta rastros imperceptibles para otras especies.',
      },
    ],
    possiblePersonalities: [
      {
        id: 'per-lunacorno-serena',
        name: 'Serena',
        temperament: 'Majestuosa y ecuánime',
        behavioralNote: 'Camina con absoluta calma sobre espejos de agua sin apenas perturbar la superficie.',
      },
      {
        id: 'per-lunacorno-misteriosa',
        name: 'Misteriosa',
        temperament: 'Enigmática y selectiva',
        behavioralNote: 'Solo permite que el cuidador toque su crin cuando la afinidad es profunda.',
      },
    ],
    synergyTags: [
      { id: 'tag-magica', category: 'caracteristica', label: 'Afinidad mágica' },
      { id: 'tag-misteriosa', category: 'comportamiento', label: 'Misteriosa' },
      { id: 'tag-percepcion', category: 'especialidad', label: 'Percepción' },
    ],
    compatibilities: [
      {
        speciesId: 'ramafiel',
        affinity: 'armonia',
        reason: 'Comparten serenidad natural y fortalecen la calma del entorno.',
      },
      {
        speciesId: 'velumbrio',
        affinity: 'armonia',
        reason: 'Combinan percepción nocturna y sensibilidad mágica en perfecto equilibrio.',
      },
      {
        speciesId: 'brillin',
        affinity: 'neutral',
        reason: 'Observa con amable distancia los juegos luminosos de Brillín.',
      },
    ],
    illustrationSrc: `${import.meta.env.BASE_URL}assets/creatures/lunacorno.jpg`,
    variocolorFilter: 'hue-rotate(290deg) saturate(1.55) brightness(1.1)',
    variocolorAccent: '#ff9de2',
  },
];

export function getSpeciesById(speciesId: string): CreatureSpecies | undefined {
  return INITIAL_SPECIES.find((species) => species.id === speciesId);
}
