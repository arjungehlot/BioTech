import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import App from './App';
import ErrorBoundary from './components/ui/ErrorBoundary';
import './index.css';
import { dataService } from './services/dataService';
import { batchService } from './services/batchService';
import { inventoryService } from './services/inventoryService';
import { orderService } from './services/orderService';
import { qcService } from './services/qcService';
import { financeService } from './services/financeService';
// Console helper for demos / debugging: window.__erp.dataService.list('customers')
window.__erp = { dataService, batchService, inventoryService, orderService, qcService, financeService };

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <HashRouter>
        <App />
        <Toaster position="top-right" richColors closeButton toastOptions={{ style: { fontSize: '13px' } }} />
      </HashRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
