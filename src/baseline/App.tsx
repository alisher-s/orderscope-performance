import { BrowserRouter, Route, Routes } from 'react-router';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/OrdersPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { Layout } from './components/Layout';

// BASELINE: every page (and everything it imports: charts, Excel export, lodash)
// is part of the single initial bundle, whichever page the user opens.
export function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <Sidebar />
        <Header />
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </div>
    </BrowserRouter>
  );
}
