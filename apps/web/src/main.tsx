import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Home from './pages/Home';
import Auth from './pages/Auth';
import Projects from './pages/Projects';
import MyDesigns from './pages/MyDesigns';
import BuyerDashboard from './pages/BuyerDashboard';
import Profile from './pages/Profile';
import SharedDesign from './pages/SharedDesign';
import DesignDetail from './pages/DesignDetail';
import './index.css';

const Studio = lazy(() => import('./pages/Studio'));
const AdminWorkspace = lazy(() => import('./pages/AdminDashboard'));
const SalesWorkspace = lazy(() =>
  import('./pages/Workspace').then((m) => ({ default: m.SalesWorkspace }))
);

const queryClient = new QueryClient();

function Protected({ children }: { children: React.ReactNode }) {
  return localStorage.getItem('hs_token') ? <>{children}</> : <Navigate to="/login" replace />;
}

function PageFallback() {
  return (
    <div className="page">
      <p className="muted">Loading workspace…</p>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/studio" element={<Studio />} />
            <Route path="/login" element={<Auth />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/dashboard" element={<Protected><BuyerDashboard /></Protected>} />
            <Route path="/profile" element={<Protected><Profile /></Protected>} />
            <Route path="/designs" element={<Protected><MyDesigns /></Protected>} />
            <Route path="/designs/:id" element={<Protected><DesignDetail /></Protected>} />
            <Route path="/shared/:token" element={<SharedDesign />} />
            <Route path="/admin" element={<Protected><AdminWorkspace /></Protected>} />
            <Route path="/sales" element={<Protected><SalesWorkspace /></Protected>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
