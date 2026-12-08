import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { ExperimentPage } from './pages/ExperimentPage';
import { HeleShawPage } from './pages/HeleShawPage';
import { FormulaLibraryPage } from './pages/FormulaLibraryPage';
import { ObservationHistoryPage } from './pages/ObservationHistoryPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/experiments/:experimentId" element={<ExperimentPage />} />
          <Route path="/demonstrations/hele-shaw" element={<HeleShawPage />} />
          <Route
            path="/reference/reynolds-number"
            element={<ExperimentPage forcedId="reynolds-number" />}
          />
          <Route path="/reference/formula-library" element={<FormulaLibraryPage />} />
          <Route path="/observations" element={<ObservationHistoryPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
};

export default App;
