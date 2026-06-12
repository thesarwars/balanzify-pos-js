import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { I18nProvider } from './i18n';
import Layout from './components/Layout';
import { RouteErrorBoundary } from './components/ErrorBoundary';
import Login from './pages/Login';
import PWAStatus from './components/PWAStatus';
import Register from './pages/Register';
import { DashboardSkeleton, TableSkeleton } from './components/Skeletons';
import Categories from './pages/Categories';
import Locations from './pages/Locations';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const POS = lazy(() => import('./pages/POS'));
const Products = lazy(() => import('./pages/Products'));
const Stock = lazy(() => import('./pages/Stock'));
const Adjustments = lazy(() => import('./pages/Adjustments'));
const Transfers = lazy(() => import('./pages/Transfers'));
const PurchaseOrders = lazy(() => import('./pages/PurchaseOrders'));
const Suppliers = lazy(() => import('./pages/Suppliers'));
const Sales = lazy(() => import('./pages/Sales'));
const Customers = lazy(() => import('./pages/Customers'));
const Projects = lazy(() => import('./pages/Projects'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Reports = lazy(() => import('./pages/Reports'));
const Users = lazy(() => import('./pages/Users'));
const Stocktake = lazy(() => import('./pages/Stocktake'));
const Variants = lazy(() => import('./pages/Variants'));
const Coupons = lazy(() => import('./pages/Coupons'));
const Loyalty = lazy(() => import('./pages/Loyalty'));
const PettyCash = lazy(() => import('./pages/PettyCash'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Insights        = lazy(() => import('./pages/Insights'));
const Settings        = lazy(() => import('./pages/Settings'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Pharmacy = lazy(() => import('./pages/Pharmacy'));
const Modules  = lazy(() => import('./pages/Modules'));
const Hotel      = lazy(() => import('./pages/Hotel'));
const Restaurant = lazy(() => import('./pages/Restaurant'));
const Wholesale    = lazy(() => import('./pages/Wholesale'));
const Construction = lazy(() => import('./pages/Construction'));

const PageLoader = ({ skeleton: Skeleton }) => Skeleton ? <Skeleton /> : (
  <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F4F6F9' }}>
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 20, fontWeight: 700, color: '#1B3A6B', marginBottom: 8 }}>Balanzify</div>
      <div style={{ color: '#6B7280', fontSize: 13 }}>Loading...</div>
    </div>
  </div>
);

// Cashier mode: the till is home. Owners and managers land on Dashboard.
const HomeByRole = ({ Dashboard: D, skeleton }) => {
  const { user } = useAuth();
  if (user?.role === 'cashier') return <Navigate to="/pos" replace />;
  return <Page Component={D} skeleton={skeleton} />;
};

const Protected = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader skeleton={DashboardSkeleton} />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

const Page = ({ Component, skeleton }) => (
  <RouteErrorBoundary>
    <Suspense fallback={<PageLoader skeleton={skeleton} />}>
      <Component />
    </Suspense>
  </RouteErrorBoundary>
);

export default function App() {
  useEffect(() => { window.__hideSplash?.(); }, []);

  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <PWAStatus />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: { fontSize: 13, fontFamily: '-apple-system,sans-serif' },
              success: { style: { background: '#2D6A4F', color: '#fff' } },
              error: { style: { background: '#A32D2D', color: '#fff' } },
            }}
          />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<Suspense fallback={null}><ForgotPassword /></Suspense>} />
            <Route path="/reset-password" element={<Suspense fallback={null}><ResetPassword /></Suspense>} />
            <Route path="/" element={<Protected><Layout /></Protected>}>
              <Route index element={<HomeByRole Dashboard={Dashboard} skeleton={DashboardSkeleton} />} />
              <Route path="Categories" element={<Page Component={Categories} />} />
              <Route path="locations" element={<Page Component={Locations} />} />
              <Route path="pos" element={<Page Component={POS} />} />
              <Route path="products" element={<Page Component={Products} skeleton={TableSkeleton} />} />
              <Route path="stock" element={<Page Component={Stock} skeleton={TableSkeleton} />} />
              <Route path="stocktake" element={<Page Component={Stocktake} skeleton={TableSkeleton} />} />
              <Route path="products/:productId/variants" element={<Page Component={Variants} skeleton={TableSkeleton} />} />
              <Route path="coupons" element={<Page Component={Coupons} skeleton={TableSkeleton} />} />
              <Route path="loyalty" element={<Page Component={Loyalty} />} />
              <Route path="petty-cash" element={<Page Component={PettyCash} skeleton={TableSkeleton} />} />
              <Route path="adjustments" element={<Page Component={Adjustments} skeleton={TableSkeleton} />} />
              <Route path="transfers" element={<Page Component={Transfers} skeleton={TableSkeleton} />} />
              <Route path="purchase-orders" element={<Page Component={PurchaseOrders} skeleton={TableSkeleton} />} />
              <Route path="suppliers" element={<Page Component={Suppliers} skeleton={TableSkeleton} />} />
              <Route path="sales" element={<Page Component={Sales} skeleton={TableSkeleton} />} />
              <Route path="customers" element={<Page Component={Customers} skeleton={TableSkeleton} />} />
              <Route path="projects" element={<Page Component={Projects} />} />
              <Route path="tasks" element={<Page Component={Tasks} skeleton={TableSkeleton} />} />
              <Route path="reports" element={<Page Component={Reports} skeleton={DashboardSkeleton} />} />
              <Route path="users" element={<Protected roles={['owner','manager']}><Page Component={Users} skeleton={TableSkeleton} /></Protected>} />
              <Route path="insights" element={<Page Component={Insights} />} />
              <Route path="pharmacy" element={<Page Component={Pharmacy} skeleton={DashboardSkeleton} />} />
              <Route path="modules" element={<Page Component={Modules} />} />
              <Route path="hotel" element={<Page Component={Hotel} skeleton={DashboardSkeleton} />} />
              <Route path="restaurant" element={<Page Component={Restaurant} skeleton={DashboardSkeleton} />} />
              <Route path="wholesale" element={<Page Component={Wholesale} skeleton={TableSkeleton} />} />
              <Route path="construction" element={<Page Component={Construction} skeleton={DashboardSkeleton} />} />
              <Route path="settings" element={<Page Component={Settings} />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}
