import { dataService as ds } from './dataService';
import { inventoryService } from './inventoryService';
import { financeService } from './financeService';
import { batchService } from './batchService';
import { fmtDate, num } from '../lib/format';
import { differenceInCalendarDays, parseISO, addDays, format } from 'date-fns';

export const notificationService = {
  build() {
    const s = ds.getObj('settings'); const t = s.thresholds || {}; const on = s.notifications || {}; const out = []; const today = new Date(); const iso = (d) => format(d, 'yyyy-MM-dd');
    const add = (key, type, priority, title, detail, link, ref) => { if (on[key] === false) return; out.push({ id: `${type}:${ref}`, type, priority, title, detail, link }); };
    inventoryService.lowStock().forEach((m) => add('lowStock', 'Low Stock', 'High', `${m.name} is below minimum`, `Stock ${num(m.currentStock, 2)} ${m.unit} (min ${m.minStock})`, '/inventory/low-stock', m.id));
    inventoryService.expiring(t.expiryDays || 60).forEach((l) => { const m = ds.get('rawMaterials', l.materialId) || {}; const d = differenceInCalendarDays(parseISO(l.expiryDate), today); add('expiry', 'Expiring Materials', d < 0 ? 'High' : 'Medium', `${m.name} lot ${l.lotNo} ${d < 0 ? 'expired' : 'expires soon'}`, `Expiry ${fmtDate(l.expiryDate)} · ${num(l.qty, 2)} ${m.unit || ''}`, '/inventory/expiry', l.id); });
    ds.list('qcInspections').filter((q) => !q.released).forEach((q) => add('pendingQc', 'Pending QC', 'Medium', `QC pending for ${q.batchId}`, `${q.id} · lot ${num(q.lotQty)} plantlets · ${q.approvalStatus}`, '/qc/pending', q.id));
    ds.list('productionBatches').filter((b) => b.status === 'Active' && !['Saleable', 'Completed'].includes(b.stage)).forEach((b) => {
      const sm = batchService.summary(b.id); const dates = [b.initiationDate, ...sm.mults.map((m) => m.subcultureDate), ...sm.roots.map((r) => r.completionDate || r.transferDate), ...sm.prims.map((p) => p.transferDate), ...sm.secs.map((x) => x.transferDate), ...sm.qcs.map((q) => q.inspectionDate)].filter(Boolean).sort(); const last = dates[dates.length - 1];
      if (last && differenceInCalendarDays(today, parseISO(last)) > (t.stagnantBatchDays || 45)) add('delays', 'Production Delays', 'High', `${b.id} has no stage activity for ${differenceInCalendarDays(today, parseISO(last))} days`, `Current stage: ${b.stage}`, `/batches/${b.id}`, b.id);
    });
    const lim = iso(addDays(today, t.hardeningDueDays || 7));
    [['primaryHardening', 'Primary', 'In Progress'], ['secondaryHardening', 'Secondary', 'In Progress']].forEach(([c, label, st]) => ds.list(c).filter((r) => r.status === st && r.expectedReadyDate && r.expectedReadyDate <= lim).forEach((r) => add('hardening', 'Hardening Activities Due', 'Medium', `${label} hardening ${r.id} due`, `${r.batchId} · expected ready ${fmtDate(r.expectedReadyDate)}`, c === 'primaryHardening' ? '/hardening/primary' : '/hardening/secondary', r.id)));
    ds.list('salesOrders').filter((o) => ['Confirmed', 'Partially Allocated'].includes(o.status)).forEach((o) => add('orders', 'Pending Orders', 'Medium', `Order ${o.id} awaiting allocation`, `${num(o.qty)} plantlets · ${(ds.get('customers', o.customerId) || {}).name}`, '/sales/orders', o.id));
    ds.list('dispatches').filter((d) => d.status === 'Packed').forEach((d) => add('dispatch', 'Pending Dispatches', 'Medium', `Dispatch ${d.id} pending`, `${d.orderId} · ${num(d.qty)} plantlets`, '/dispatch/dispatches', d.id));
    financeService.invoices().filter((i) => i.status === 'Overdue').forEach((i) => add('payments', 'Outstanding Payments', 'High', `Invoice ${i.id} overdue`, `Balance ${'₹' + num(i.balance)} · due ${fmtDate(i.dueDate)}`, '/finance/invoices', i.id));
    ds.list('farmerTickets').filter((x) => x.status !== 'Resolved' && x.status !== 'Closed').forEach((x) => add('complaints', 'Farmer Complaints', x.priority === 'High' ? 'High' : 'Medium', `${x.category} ${x.id} is ${x.status}`, (ds.get('customers', x.customerId) || {}).name || '', '/crm/tickets', x.id));
    const cl = iso(addDays(today, t.calibrationDays || 30)); ds.list('maintenance').filter((m) => m.nextDueDate <= cl).forEach((m) => add('calibration', 'Equipment Calibration Due', m.nextDueDate < iso(today) ? 'High' : 'Medium', `${m.equipment} ${m.type.toLowerCase()} due`, `Due ${fmtDate(m.nextDueDate)}`, '/compliance/maintenance', m.id));
    const dl = iso(addDays(today, t.docExpiryDays || 60)); ds.list('sopDocuments').filter((d) => d.expiryDate && d.expiryDate <= dl).forEach((d) => add('documents', 'Document Expiry', 'Medium', `${d.title} review due`, `Expires ${fmtDate(d.expiryDate)}`, '/compliance/sops', d.id));
    const read = new Set(ds.list('notifications').filter((n) => n.read).map((n) => n.id));
    const pr = { High: 0, Medium: 1, Low: 2 };
    return out.map((n) => ({ ...n, read: read.has(n.id) })).sort((a, b) => pr[a.priority] - pr[b.priority]);
  },
  markRead(ids) { const cur = ds.list('notifications'); const have = new Set(cur.map((n) => n.id)); const add = ids.filter((i) => !have.has(i)).map((id) => ({ id, read: true })); ds.importCollection('notifications', [...cur.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)), ...add]); },
};
