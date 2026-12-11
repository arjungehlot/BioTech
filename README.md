# Ruddhi Biotech ERP (frontend-only)

Complete ERP frontend for **Ruddhi Biotech Pvt. Ltd.** – G9 Grand Naine banana tissue-culture manufacturing.
React + Vite + Tailwind + React Router + Recharts + Framer Motion + React Hook Form + Zod + TanStack Table + date-fns + Sonner.
No backend: all data is seeded from `src/data/*.json` and persisted in the browser's `localStorage`.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/ (uses relative paths + hash routing, so it can be opened from any static host)
npm run seed       # regenerate the demo JSON seed files in src/data
```

## Structure

```
src/
  data/            seed JSON (demonstration data only – not company records)
  services/        storageService, dataService (repository + audit log), batchService, inventoryService,
                   productionService, orderService, qcService, financeService, reportService,
                   notificationService, validationService, authService
  config/          entities.js (declarative CRUD config for every module), views.js (derived read-only lists),
                   reports.js (19 reports), navigation.js (sidebar / routes)
  components/      layout (Sidebar, Header), table (DataTable), crud (EntityPage, EntityForm, EntityDetail, ViewPage), ui
  pages/           Dashboard, BatchDetail (journey, reconciliation, timeline), Traceability, Notifications,
                   ReportsPage, Settings (roles, company, numbering, backup/restore, ...), Misc (payroll, finance summary)
```

One universal CRUD engine (`EntityPage` + `EntityForm` + `EntityDetail` + `DataTable`) drives every module from the config in `src/config/entities.js`.
Add / Edit / View always open in the right-side drawer.

## Key business rules implemented

* Production chain is linked by IDs: mother plant → explant → batch (RB-G9-YYYY-NNN) → initiation → multiplication cycles → rooting → primary hardening → secondary hardening → QC → saleable stock → allocation → dispatch.
  Each stage validates against the previous stage's available quantity; quantity reconciliation per batch is on the batch journey page.
* Only an authorised QC approval (role permission `qc → approve`) moves accepted plantlets into saleable stock. Rejected / contaminated / reserved quantities never count as saleable.
* Allocations reserve saleable stock; dispatch confirmation (not creation) deducts it; partial dispatches supported; dispatch beyond allocation is blocked.
* GRN completion posts stock inward (lots with expiry); outward / consumption / adjustment / transfer are validated so stock can never go negative.
* Order totals, balances, invoices, receipts, outstanding, payables, cash book and dashboard figures are all derived from transactions.

## Notes / limits

* Permissions are **application-level demonstration only** (switch role from the profile menu); real authorisation needs a trusted backend.
* Finance screens are a prototype, not certified accounting or GST filing software.
* The NCS-TCP page is a configurable checklist – it does not assume certification.
* Each customer order has one product line (multiple batch allocations per order are supported).
* `window.__erp` exposes the services in the browser console for demos / debugging.
* Data lives in this browser only – use *Settings → Data Backup & Restore* to export JSON regularly.
