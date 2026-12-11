import { dataService as ds } from './dataService';
import { batchService } from './batchService';
import { inventoryService } from './inventoryService';
import { financeService } from './financeService';
import { orderService } from './orderService';
import { round2, safeDiv } from '../lib/format';
import { format, startOfWeek, startOfMonth, subMonths, subDays, addDays, parseISO, differenceInCalendarDays, startOfYear, endOfMonth, eachMonthOfInterval } from 'date-fns';

const iso = (d) => format(d, 'yyyy-MM-dd');
const sum = (a, k) => a.reduce((s, r) => s + (Number(typeof k === 'function' ? k(r) : r[k]) || 0), 0);
export const RANGES = [['today', 'Today'], ['week', 'This Week'], ['month', 'This Month'], ['3m', 'Last 3 Months'], ['year', 'This Year'], ['custom', 'Custom Range']];

export function resolveRange(key, custom) {
  const now = new Date(); const to = iso(now); let from;
  if (key === 'today') from = to; else if (key === 'week') from = iso(startOfWeek(now, { weekStartsOn: 1 })); else if (key === 'month') from = iso(startOfMonth(now));
  else if (key === '3m') from = iso(subMonths(now, 3)); else if (key === 'year') from = iso(startOfYear(now));
  else { from = (custom && custom.from) || iso(subMonths(now, 1)); return { from, to: (custom && custom.to) || to }; }
  return { from, to };
}
export const prevRange = ({ from, to }) => { const n = differenceInCalendarDays(parseISO(to), parseISO(from)) + 1; return { from: iso(subDays(parseISO(from), n)), to: iso(subDays(parseISO(from), 1)) }; };
const change = (cur, prev) => (prev > 0 ? round2(((cur - prev) / prev) * 100) : null);

function flows({ from, to }) {
  const inR = (d) => d && d >= from && d <= to;
  const orders = ds.list('salesOrders').filter((o) => !['Draft', 'Cancelled'].includes(o.status) && inR(o.date));
  const rooted = sum(ds.list('rootingRecords').filter((r) => inR(r.completionDate || r.transferDate)), 'rootedQty');
  const sales = sum(orders, 'total'); const farmers = ds.list('customers').filter((c) => inR(c.registrationDate)).length;
  const newBatches = ds.list('productionBatches').filter((b) => inR(b.initiationDate)).length;
  return { rooted, sales, farmers, orders: orders.length, newBatches };
}

export const reportService = {
  dashboard(range) {
    const cur = flows(range); const prev = flows(prevRange(range)); const { from, to } = range; const inR = (d) => d && d >= from && d <= to;
    const stock = inventoryService.plantletStock(); const sums = ds.list('productionBatches').map((b) => ({ b, s: batchService.summary(b.id) }));
    const inPrimary = sum(sums, (x) => x.s.primaryActive), inSecondary = sum(sums, (x) => x.s.secondaryActive);
    const pendingQc = ds.list('qcInspections').filter((q) => !q.released);
    const openOrders = ds.list('salesOrders').filter((o) => ['Confirmed', 'Partially Allocated', 'Fully Allocated', 'Ready for Dispatch', 'Partially Dispatched', 'Dispatched'].includes(o.status));
    const pendingOrders = openOrders.filter((o) => o.status !== 'Dispatched');
    const outstanding = financeService.outstandingTotal();
    const kpis = {
      produced: { value: cur.rooted, change: change(cur.rooted, prev.rooted) },
      activeBatches: { value: ds.list('productionBatches').filter((b) => b.status === 'Active').length, sub: `${cur.newBatches} started in period` },
      primary: { value: inPrimary }, secondary: { value: inSecondary },
      qcPending: { value: pendingQc.length, sub: `${sum(pendingQc, 'lotQty').toLocaleString('en-IN')} plantlets in lots` },
      saleable: { value: sum(stock, 'saleable'), sub: `${sum(stock, 'reserved').toLocaleString('en-IN')} reserved` },
      pendingOrders: { value: pendingOrders.length, sub: `${sum(pendingOrders, 'qty').toLocaleString('en-IN')} plantlets` },
      sales: { value: cur.sales, change: change(cur.sales, prev.sales), sub: `${cur.orders} orders` },
      outstanding: { value: outstanding, sub: `${financeService.invoices().filter((i) => i.balance > 0).length} open invoices` },
      farmers: { value: ds.list('customers').length, change: change(cur.farmers, prev.farmers), sub: `${cur.farmers} new in period` },
    };
    // monthly series
    const end = parseISO(to); const startM = subMonths(startOfMonth(end), 5); const rs = parseISO(from) < startM ? startOfMonth(parseISO(from)) : startM;
    const months = eachMonthOfInterval({ start: rs, end }).slice(-12).map((d) => ({ key: format(d, 'yyyy-MM'), label: format(d, 'MMM yy') }));
    const mk = (d) => (d || '').slice(0, 7);
    const monthly = months.map((m) => ({ month: m.label, Multiplied: sum(ds.list('multiplicationCycles').filter((x) => mk(x.subcultureDate) === m.key), 'healthyQty'), Rooted: sum(ds.list('rootingRecords').filter((x) => mk(x.completionDate || x.transferDate) === m.key), 'rootedQty'), Hardened: sum(ds.list('primaryHardening').filter((x) => mk(x.transferDate) === m.key), 'initialQty') }));
    const salesM = months.map((m) => ({ month: m.label, Sales: sum(ds.list('salesOrders').filter((o) => !['Draft', 'Cancelled'].includes(o.status) && mk(o.date) === m.key), 'total'), Collections: sum(ds.list('payments').filter((p) => p.type === 'Receipt' && mk(p.date) === m.key), 'amount') }));
    const batchWise = sums.filter((x) => x.s.roots.length).map(({ b, s }) => ({ batch: b.id.slice(-3), Rooted: sum(s.roots, 'rootedQty'), Hardened: sum(s.secs, 'initialQty'), Approved: s.approvedTotal }));
    const stage = [['In Lab (WIP)', sum(stock, 'wip')], ['Primary Hardening', inPrimary], ['Secondary Hardening', inSecondary], ['QC Pending', sum(stock, 'qcPending')], ['Saleable', sum(stock, 'saleable')], ['Reserved', sum(stock, 'reserved')], ['Dispatched', sum(stock, 'dispatched')]].map(([name, value]) => ({ name, value })).filter((x) => x.value > 0);
    const survival = sums.filter((x) => x.s.prims.length).map(({ b, s }) => { const init = sum(s.prims, 'initialQty') + sum(s.secs, 'initialQty'); const mort = sum(s.prims, 'mortalityQty') + sum(s.secs, 'mortalityQty'); return { batch: b.id.slice(-3), Survived: init - mort, Mortality: mort }; });
    const rates = sums.filter((x) => x.s.inits.length).map(({ b, s }) => { const gross = sum(s.inits, 'explantQty') + sum(s.mults, 'newQty'); return { batch: b.id.slice(-3), Contamination: round2(safeDiv(s.contamination, gross) * 100), Rejection: round2(safeDiv(s.rejected, gross + sum(s.roots, 'cultureQty')) * 100) }; });
    const orderStatus = Object.entries(ds.list('salesOrders').reduce((m, o) => ((m[o.status] = (m[o.status] || 0) + 1), m), {})).map(([name, value]) => ({ name, value }));
    const cons = {}; ds.list('stockMovements').filter((m) => m.itemType === 'Material' && ['Consumption', 'Outward'].includes(m.type) && inR(m.date)).forEach((m) => { const mat = ds.get('rawMaterials', m.itemId); if (!mat) return; cons[mat.category] = (cons[mat.category] || 0) + m.qty * mat.price; });
    const consumption = Object.entries(cons).map(([name, value]) => ({ name, Value: Math.round(value) }));
    const lists = {
      recentBatches: [...ds.list('productionBatches')].sort((a, b) => b.initiationDate.localeCompare(a.initiationDate)).slice(0, 6),
      pendingQc: pendingQc.slice(0, 6),
      hardeningDue: [...ds.list('primaryHardening').map((r) => ({ ...r, kind: 'Primary' })), ...ds.list('secondaryHardening').map((r) => ({ ...r, kind: 'Secondary' }))].filter((r) => r.status === 'In Progress').sort((a, b) => (a.expectedReadyDate || '').localeCompare(b.expectedReadyDate || '')).slice(0, 6),
      recentOrders: [...ds.list('salesOrders')].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6),
      pendingDispatches: ds.list('dispatches').filter((d) => d.status === 'Packed').slice(0, 6),
      lowStock: inventoryService.lowStock().slice(0, 6),
      complaints: ds.list('farmerTickets').filter((t) => t.category === 'Complaint').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
      activity: [...ds.list('auditLogs')].sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 8),
    };
    return { kpis, monthly, salesM, batchWise, stage, survival, rates, orderStatus, consumption, lists };
  },
  traceability(batchId) {
    const allocs = ds.list('batchAllocations').filter((a) => a.batchId === batchId && a.status !== 'Cancelled');
    return ds.list('dispatches').filter((d) => d.batchId === batchId && d.status !== 'Cancelled').map((d) => { const o = ds.get('salesOrders', d.orderId) || {}; const c = ds.get('customers', o.customerId) || {}; return { id: d.id, batchId, orderId: d.orderId, customer: c.name, customerId: c.id, village: c.village, district: c.district, mobile: c.mobile, qty: d.qty, dispatchDate: d.dispatchDate, lrNo: d.lrNo, status: d.status }; })
      .concat(allocs.filter((a) => !ds.list('dispatches').some((d) => d.allocationId === a.id && d.status !== 'Cancelled')).map((a) => { const o = ds.get('salesOrders', a.orderId) || {}; const c = ds.get('customers', o.customerId) || {}; return { id: a.id, batchId, orderId: a.orderId, customer: c.name, customerId: c.id, village: c.village, district: c.district, mobile: c.mobile, qty: a.qty, dispatchDate: '', lrNo: '', status: 'Allocated (not dispatched)' }; }));
  },
};
export { orderService, addDays, endOfMonth };
