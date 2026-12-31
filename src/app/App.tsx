import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useGameStore } from '@/state/useGameStore';
import { useCreaturesStore } from '@/state/useCreaturesStore';
import { useExplorationStore } from '@/state/useExplorationStore';
import { useSanctuaryStore } from '@/state/useSanctuaryStore';
import { useIdleStore } from '@/state/useIdleStore';
import { useIncubationStore } from '@/state/useIncubationStore';
import { useInventoryStore } from '@/state/useInventoryStore';
import { useExpeditionsStore } from '@/state/useExpeditionsStore';
import { useAuthStore } from '@/state/useAuthStore';
import { AppRoutes } from './routes';

export function App() {
  const hydrateProfile = useGameStore((state) => state.hydrate);
  const ownerId = useGameStore((state) => state.profile.ownerId);
  const sanctuaryName = useGameStore((state) => state.profile.sanctuaryName);
  const isProfileHydrated = useGameStore((state) => state.isHydrated);
  const hydrateCreatures = useCreaturesStore((state) => state.hydrate);
  const isCreaturesHydrated = useCreaturesStore((state) => state.isHydrated);
  const hydrateExploration = useExplorationStore((state) => state.hydrate);
  const hydrateSanctuary = useSanctuaryStore((state) => state.hydrate);
  const hydrateIdle = useIdleStore((state) => state.hydrate);
  const hydrateIncubation = useIncubationStore((state) => state.hydrate);
  const hydrateInventory = useInventoryStore((state) => state.hydrate);
  const hydrateExpeditions = useExpeditionsStore((state) => state.hydrate);
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  useEffect(() => {
    void hydrateProfile();
    void hydrateExploration();
    void hydrateInventory();
    void hydrateExpeditions();
    void initializeAuth();
  }, [hydrateProfile, hydrateExploration, hydrateInventory, hydrateExpeditions, initializeAuth]);

  useEffect(() => {
    if (isProfileHydrated) {
      void hydrateCreatures(ownerId);
    }
  }, [isProfileHydrated, ownerId, hydrateCreatures]);

  useEffect(() => {
    if (isProfileHydrated && isCreaturesHydrated) {
      void hydrateSanctuary(ownerId, sanctuaryName);
      void hydrateIdle();
      void hydrateIncubation();
    }
  }, [isProfileHydrated, isCreaturesHydrated, ownerId, sanctuaryName, hydrateSanctuary, hydrateIdle, hydrateIncubation]);

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppRoutes />
    </BrowserRouter>
  );
}
