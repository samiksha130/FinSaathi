import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { FinSaathiProvider } from './context/FinSaathiContext';
import { AppShell } from './components/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { StatementUploadPage } from './pages/StatementUploadPage';
import { StatementAnalysisPage } from './pages/StatementAnalysisPage';
import { PaySentryCheckPage } from './pages/PaySentryCheckPage';
import { PaySentryResultsPage } from './pages/PaySentryResultsPage';
import { PersonalRiskOverviewPage } from './pages/PersonalRiskOverviewPage';
import { InvestigationWorkbenchPage } from './pages/InvestigationWorkbenchPage';
import { AssistantPage } from './pages/AssistantPage';

export default function App() {
  return (
    <BrowserRouter>
      <FinSaathiProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/statements/upload" element={<StatementUploadPage />} />
            <Route path="/statements/analysis" element={<StatementAnalysisPage />} />
            <Route path="/paysentry" element={<PaySentryCheckPage />} />
            <Route path="/paysentry/results" element={<PaySentryResultsPage />} />
            <Route path="/risk-overview" element={<PersonalRiskOverviewPage />} />
            <Route path="/workbench" element={<InvestigationWorkbenchPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </FinSaathiProvider>
    </BrowserRouter>
  );
}
