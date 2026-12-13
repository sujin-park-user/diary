import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { requestPersistence } from './db/db';
import { ToastProvider } from './hooks/useToast';
import { CalendarPage } from './routes/CalendarPage';
import { DayPage } from './routes/DayPage';
import { TabBar } from './components/TabBar';
import './styles/tokens.css';
import './styles/app.css';

requestPersistence();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<CalendarPage />} />
          <Route path="/:year/:month" element={<CalendarPage />} />
          <Route path="/day/:date" element={<DayPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <TabBar />
      </HashRouter>
    </ToastProvider>
  </StrictMode>,
);
