import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { HomePage } from '@/pages/HomePage';
import { SanctuaryPage } from '@/pages/SanctuaryPage';
import { CreaturesPage } from '@/pages/CreaturesPage';
import { ExplorationPage } from '@/pages/ExplorationPage';
import { ActivitiesPage } from '@/pages/ActivitiesPage';
import { ExpeditionsPage } from '@/pages/ExpeditionsPage';
import { InventoryPage } from '@/pages/InventoryPage';
import { EquipmentPage } from '@/pages/EquipmentPage';
import { ResearchPage } from '@/pages/ResearchPage';
import { SocialPage } from '@/pages/SocialPage';
import { ProfilePage } from '@/pages/ProfilePage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/santuario" element={<SanctuaryPage />} />
        <Route path="/criaturas" element={<CreaturesPage />} />
        <Route path="/exploracion" element={<ExplorationPage />} />
        <Route path="/actividades" element={<ActivitiesPage />} />
        <Route path="/expediciones" element={<ExpeditionsPage />} />
        <Route path="/inventario" element={<InventoryPage />} />
        <Route path="/equipamiento" element={<EquipmentPage />} />
        <Route path="/investigacion" element={<ResearchPage />} />
        <Route path="/social" element={<SocialPage />} />
        <Route path="/perfil" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
