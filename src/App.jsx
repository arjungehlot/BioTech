import { lazy, Suspense, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import EntityPage, { AccessDenied } from './components/crud/EntityPage';
import ViewPage from './components/crud/ViewPage';
import ErrorBoundary from './components/ui/ErrorBoundary';
import { FLAT } from './config/navigation';
import { VIEWS } from './config/views';
import { usePerm } from './context/hooks';
import { batchService } from './services/batchService';
import { dataService as ds } from './services/dataService';
import { useDb } from './context/hooks';
import { useEffect } from 'react';

const L = (f, n) => lazy(() => f().then((m) => ({ default: n ? m[n] : m.default })));
const PAGES = {
  Dashboard: L(() => import('./pages/Dashboard')), Notifications: L(() => import('./pages/Notifications')), ItemMaster: L(() => import('./pages/ItemMaster')), Traceability: L(() => import('./pages/Traceability')), Payroll: L(() => import('./pages/Misc'), 'Payroll'), FinancialSummary: L(() => import('./pages/Misc'), 'FinancialSummary'), NcsTcp: L(() => import('./pages/Misc'), 'NcsTcp'),
  Roles: L(() => import('./pages/Settings'), 'Roles'), CompanySettings: L(() => import('./pages/Settings'), 'CompanySettings'), NotificationSettings: L(() => import('./pages/Settings'), 'NotificationSettings'), NumberingSettings: L(() => import('./pages/Settings'), 'NumberingSettings'), Backup: L(() => import('./pages/Settings'), 'Backup'), Preferences: L(() => import('./pages/Settings'), 'Preferences'),
};
const BatchDetail = L(() => import('./pages/BatchDetail')); const ReportsPage = L(() => import('./pages/ReportsPage'));
const Fallback = () => <div className="p-10 text-center text-xs text-slate-400">Loading…</div>;

function RouteEl({ c }) {
  const can = usePerm();
  const def = useMemo(() => (c.view ? { ...VIEWS[c.view], group: c.sectionKey } : null), [c]);
  if (!can(c.sectionKey, 'view') && !c.group) return <AccessDenied />;
  if (c.entity) return <EntityPage key={c.path} entity={c.entity} title={c.title || c.label} description={c.description} baseFilter={c.baseFilter} defaults={c.defaults} hideAdd={c.hideAdd} group={c.group || (c.sectionKey === 'overview' ? undefined : undefined)} />;
  if (c.view) return <ViewPage key={c.path} def={def} />;
  if (c.report) return <Suspense fallback={<Fallback />}><ReportsPage key={c.report} id={c.report} /></Suspense>;
  const P = PAGES[c.page]; return <Suspense fallback={<Fallback />}><P /></Suspense>;
}

export default function App() {
  const [collapsed, setCollapsed] = useState(false); const [mobileOpen, setMobileOpen] = useState(false); const loc = useLocation();
  useMemo(() => { try { batchService.syncAll(); } catch (e) { console.warn(e); } }, []);
  useDb(); const density = (ds.getObj('settings').preferences || {}).density;
  useEffect(() => { document.documentElement.classList.toggle('density-comfortable', density === 'comfortable'); }, [density]);
  return (
    <div className="h-full flex bg-canvas">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header collapsed={collapsed} setCollapsed={setCollapsed} setMobileOpen={setMobileOpen} />
        <main className="flex-1 overflow-y-auto p-3 sm:p-4">
          <ErrorBoundary key={loc.pathname}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={loc.pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                <Routes location={loc}>
                  {FLAT.map((c) => <Route key={c.path} path={c.path} element={<RouteEl c={c} />} />)}
                  <Route path="/batches/:id" element={<Suspense fallback={<Fallback />}><BatchDetail /></Suspense>} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
