import React, { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import PageLoader from './components/PageLoader';
import ErrorBoundary from './components/ErrorBoundary';
import { resolveCustomDomain } from './utils/domainResolver';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const TenantWebsite = lazy(() => import('./pages/public/TenantWebsite'));
const Login = lazy(() => import('./pages/Login'));
const AccessDenied = lazy(() => import('./pages/AccessDenied'));

// Client Admin Panel
const ClientDashboardLayout = lazy(() => import('./layouts/ClientDashboardLayout'));
const ClientOverview = lazy(() => import('./pages/client/ClientOverview'));
const ClientSiteCms = lazy(() => import('./pages/client/ClientSiteCms'));
const ClientPagesManager = lazy(() => import('./pages/client/ClientPagesManager'));
const ClientFormsManager = lazy(() => import('./pages/client/ClientFormsManager'));
const ClientSeoDomain = lazy(() => import('./pages/client/ClientSeoDomain'));
const ClientSettings = lazy(() => import('./pages/client/ClientSettings'));

// Super Admin Panel (MahinERP-3 Architecture)
const SuperAdminLayout = lazy(() => import('./layouts/SuperAdminLayout'));
const SuperAdminDashboard = lazy(() => import('./pages/superadmin/SuperAdminDashboard'));

const RootRoute = () => {
  const [customTenant, setCustomTenant] = useState(null);
  const [resolving, setResolving] = useState(true);

  useEffect(() => {
    let active = true;
    resolveCustomDomain()
      .then((t) => {
        if (active && t?.tenantId) setCustomTenant(t);
      })
      .finally(() => {
        if (active) setResolving(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (resolving) return <PageLoader text="সাইট লোড হচ্ছে..." />;
  if (customTenant?.tenantId) {
    return <TenantWebsite initialTenantId={customTenant.tenantId} isCustomDomain={true} />;
  }
  return <LandingPage />;
};

const DemoPresetWrapper = () => {
  const { preset } = useParams();
  const valid = ['course', 'coaching'].includes(preset) ? preset : 'course';
  return <TenantWebsite demoPreset={valid} />;
};

function App() {
  return (
    <ErrorBoundary>
      <Toaster position="top-center" />
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Root: Custom Domain Tenant Website OR Platform Showcase */}
              <Route path="/" element={<RootRoute />} />

              {/* Strict Portal Login Routes */}
              <Route path="/mahinerp" element={<Login portalType="super_admin" />} />
              <Route path="/weberp" element={<Login portalType="client_admin" />} />

              {/* Blocked Unauthorized Login Paths -> Access Denied */}
              <Route path="/login" element={<AccessDenied />} />
              <Route path="/admin" element={<AccessDenied />} />
              <Route path="/signin" element={<AccessDenied />} />
              <Route path="/signup" element={<AccessDenied />} />
              <Route path="/auth" element={<AccessDenied />} />
              <Route path="/wp-admin" element={<AccessDenied />} />
              <Route path="/superadmin" element={<AccessDenied />} />
              <Route path="/portal-login" element={<AccessDenied />} />
              <Route path="/access-denied" element={<AccessDenied />} />

              {/* Client Admin Dashboard (/weberp -> /dashboard) */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['client_admin', 'super_admin']}>
                    <ClientDashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<ClientOverview />} />
                <Route path="cms" element={<ClientSiteCms />} />
                <Route path="pages" element={<ClientPagesManager />} />
                <Route path="forms" element={<ClientFormsManager />} />
                <Route path="seo-domain" element={<ClientSeoDomain />} />
                <Route path="backup" element={<Navigate to="/dashboard/settings?tab=cloudinary" replace />} />
                <Route path="settings" element={<ClientSettings />} />
              </Route>

              {/* Super Admin Panel (/mahinerp -> /super-admin) */}
              <Route
                path="/super-admin"
                element={
                  <ProtectedRoute allowedRoles={['super_admin']}>
                    <SuperAdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<SuperAdminDashboard />} />
                <Route path="tenants" element={<SuperAdminDashboard />} />
                <Route path="onboard" element={<SuperAdminDashboard />} />
                <Route path="hybrid-cloud" element={<SuperAdminDashboard />} />
                <Route path="domains" element={<SuperAdminDashboard />} />
                <Route path="backups" element={<SuperAdminDashboard />} />
                <Route path="settings" element={<SuperAdminDashboard />} />
                <Route path="*" element={<SuperAdminDashboard />} />
              </Route>

              {/* Preset Live Demos */}
              <Route path="/demo/:preset" element={<DemoPresetWrapper />} />
              <Route path="/demo/:preset/p/:pageSlug" element={<DemoPresetWrapper />} />

              {/* Custom Domain Custom Pages (100+ Pages) */}
              <Route path="/p/:pageSlug" element={<TenantWebsite isCustomDomain={true} />} />

              {/* Shared Platform URL Tenant Websites & Pages */}
              <Route path="/t/:tenantId" element={<TenantWebsite />} />
              <Route path="/t/:tenantId/p/:pageSlug" element={<TenantWebsite />} />

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
