import type { CreaturesModuleState } from '@/core/types';
import {
  createCreatureInstance,
  registerDiscoveryInBestiary,
} from '@/engines/creatures';
import { INITIAL_SPECIES, getSpeciesById } from './species';

/**
 * Datos de demostración separados de la lógica del motor (Fase 2).
 *
 * Incluye:
 * - Dos ejemplares de Brillín (uno normal y uno variocolor) para demostrar múltiples
 *   ejemplares de la misma especie y el multiplicador ×2.
 * - Un ejemplar de Ramafiel (normal), Velumbrío (normal) y Rocadraco (variocolor).
 * - Lunacorno permanece SIN DESCUBRIR inicialmente en el bestiario para demostrar
 *   la visualización de siluetas e información oculta.
 */
export function createDemoCreaturesState(ownerId: string): CreaturesModuleState {
  const brillin = getSpeciesById('brillin')!;
  const ramafiel = getSpeciesById('ramafiel')!;
  const velumbrio = getSpeciesById('velumbrio')!;
  const rocadraco = getSpeciesById('rocadraco')!;

  const collection = [
    createCreatureInstance({
      id: 'demo-brillin-normal-01',
      ownerId,
      species: brillin,
      nickname: 'Chispa',
      level: 4,
      experience: 65,
      isVariocolor: false,
      individualOffsets: { velocidad: 1, percepcion: 2, inteligencia: 0, fuerza: 0, resistencia: 0, afinidadMagica: 1 },
      personality: brillin.possiblePersonalities[0],
      affinityWithKeeper: 46,
      obtainedAt: '2026-12-20T18:10:00.000Z',
    }),
    createCreatureInstance({
      id: 'demo-brillin-variocolor-02',
      ownerId,
      species: brillin,
      nickname: 'Prisma',
      level: 4,
      experience: 20,
      isVariocolor: true,
      individualOffsets: { velocidad: 1, percepcion: 2, inteligencia: 0, fuerza: 0, resistencia: 0, afinidadMagica: 1 },
      personality: brillin.possiblePersonalities[1],
      affinityWithKeeper: 62,
      obtainedAt: '2026-12-22T20:45:00.000Z',
    }),
    createCreatureInstance({
      id: 'demo-ramafiel-normal-01',
      ownerId,
      species: ramafiel,
      nickname: 'Brota',
      level: 5,
      experience: 110,
      isVariocolor: false,
      individualOffsets: { resistencia: 2, afinidadMagica: 1, inteligencia: 1 },
      personality: ramafiel.possiblePersonalities[0],
      affinityWithKeeper: 54,
      obtainedAt: '2026-12-23T09:15:00.000Z',
    }),
    createCreatureInstance({
      id: 'demo-velumbrio-normal-01',
      ownerId,
      species: velumbrio,
      nickname: 'Sombra',
      level: 8,
      experience: 40,
      isVariocolor: false,
      individualOffsets: { percepcion: 2, velocidad: 1, inteligencia: 2 },
      personality: velumbrio.possiblePersonalities[1],
      affinityWithKeeper: 71,
      obtainedAt: '2026-12-24T23:30:00.000Z',
    }),
    createCreatureInstance({
      id: 'demo-rocadraco-variocolor-01',
      ownerId,
      species: rocadraco,
      nickname: 'Ópalo',
      level: 7,
      experience: 95,
      isVariocolor: true,
      individualOffsets: { fuerza: 2, resistencia: 2, percepcion: 1 },
      personality: rocadraco.possiblePersonalities[0],
      affinityWithKeeper: 58,
      obtainedAt: '2026-12-26T16:05:00.000Z',
    }),
  ];

  // Registrar en el bestiario únicamente los ejemplares realmente poseídos en la demo
  let bestiary: CreaturesModuleState['bestiary'] = {};
  for (const species of INITIAL_SPECIES) {
    bestiary[species.id] = {
      speciesId: species.id,
      speciesDiscovered: false,
      normalDiscovered: false,
      variocolorDiscovered: false,
    };
  }
  for (const creature of collection) {
    bestiary = registerDiscoveryInBestiary(bestiary, creature);
  }

  return { collection, bestiary };
}
