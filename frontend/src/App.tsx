import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout.js';
import { TicketCreatePage } from './pages/TicketCreatePage.js';
import { TicketDetailPage } from './pages/TicketDetailPage.js';
import { TicketListPage } from './pages/TicketListPage.js';

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/tickets" replace />} />
        <Route path="/tickets" element={<TicketListPage />} />
        <Route path="/tickets/new" element={<TicketCreatePage />} />
        <Route path="/tickets/:id" element={<TicketDetailPage />} />
      </Route>
    </Routes>
  );
}
