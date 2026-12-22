import { BrowserRouter, Route, Routes } from 'react-router';
import { Header } from './components/Header';
import { Layout } from './components/Layout';
import { Sidebar } from './components/Sidebar';
import { pages } from './routes';

// OPTIMIZED: route-level code splitting. Each page, and the libraries only it
// uses (Recharts for the dashboard, react-window for orders), is a separate
// chunk loaded through React.lazy (see routes.tsx).
const DashboardPage = pages['/'];
const OrdersPage = pages['/orders'];
const ReportsPage = pages['/reports'];
const SettingsPage = pages['/settings'];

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
