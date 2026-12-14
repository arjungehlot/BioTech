import { dataService as ds } from './dataService';
import { batchService } from './batchService';
import { inventoryService } from './inventoryService';
import { authService } from './authService';
import { fail } from './validationService';
import { round2 } from '../lib/format';

const sum = (a, k) => a.reduce((s, r) => s + (Number(r[k]) || 0), 0);
export const calcTotal = (qty, rate, discount, taxPct) => round2(((Number(qty) || 0) * (Number(rate) || 0) - (Number(discount) || 0)) * (1 + (Number(taxPct) || 0) / 100));
const CONFIRMED = ['Confirmed', 'Partially Allocated', 'Fully Allocated', 'Ready for Dispatch', 'Partially Dispatched'];

export const orderService = {
  allocated(oid) { return sum(ds.list('batchAllocations').filter((a) => a.orderId === oid && a.status !== 'Cancelled'), 'qty'); },
  dispatched(oid) { return sum(ds.list('dispatches').filter((d) => d.orderId === oid && ['Dispatched', 'Delivered'].includes(d.status)), 'qty'); },
  delivered(oid) { return sum(ds.list('dispatches').filter((d) => d.orderId === oid && d.status === 'Delivered'), 'qty'); },
  paid(oid) { const o = ds.get('salesOrders', oid); if (!o) return 0; return round2((o.advance || 0) + sum(ds.list('payments').filter((p) => p.type === 'Receipt' && p.orderId === oid), 'amount')); },
  balance(oid) { const o = ds.get('salesOrders', oid); return o ? round2(o.total - this.paid(oid)) : 0; },
  sync(oid) {
    const o = ds.get('salesOrders', oid); if (!o || ['Draft', 'Cancelled'].includes(o.status)) return;
    const a = this.allocated(oid), d = this.dispatched(oid), dl = this.delivered(oid);
    const packed = ds.list('dispatches').some((x) => x.orderId === oid && x.status === 'Packed');
    let s = 'Confirmed';
    if (dl >= o.qty) s = 'Delivered'; else if (d >= o.qty) s = 'Dispatched'; else if (d > 0) s = 'Partially Dispatched';
    else if (a >= o.qty) s = packed ? 'Ready for Dispatch' : 'Fully Allocated'; else if (a > 0) s = 'Partially Allocated';
    if (s !== o.status) ds.update('salesOrders', oid, { status: s }, { silent: true });
  },
  confirm(oid) { const o = ds.get('salesOrders', oid); if (o.status !== 'Draft') fail('Only draft orders can be confirmed'); ds.update('salesOrders', oid, { status: 'Confirmed' }, { summary: 'Order confirmed' }); },
  cancel(oid) { const o = ds.get('salesOrders', oid); if (this.dispatched(oid) > 0) fail('Cannot cancel an order that has dispatched stock'); ds.list('batchAllocations').filter((a) => a.orderId === oid && a.status !== 'Cancelled').forEach((a) => ds.update('batchAllocations', a.id, { status: 'Cancelled' }, { silent: true })); ds.list('dispatches').filter((x) => x.orderId === oid && x.status === 'Packed').forEach((x) => ds.update('dispatches', x.id, { status: 'Cancelled' }, { silent: true })); ds.update('salesOrders', oid, { status: 'Cancelled' }, { summary: 'Order cancelled; allocations released' }); batchService.syncAll(); },
  generateInvoice(oid) {
    const o = ds.get('salesOrders', oid); if (['Draft', 'Cancelled'].includes(o.status)) fail('Invoice can only be raised for confirmed orders');
    if (ds.list('invoices').some((i) => i.orderId === oid)) fail('An invoice already exists for this order');
    const days = 15; const due = new Date(Date.parse(o.date) + days * 864e5).toISOString().slice(0, 10);
    return ds.create('invoices', { date: ds.today(), orderId: oid, customerId: o.customerId, total: o.total, dueDate: due, notes: '' });
  },
  validateOrder(v) {
    if (!ds.get('customers', v.customerId)) fail('Select a customer', { customerId: 'Customer required' });
    const p = ds.get('products', v.productId); if (!p) fail('Select a product', { productId: 'Product required' });
    if (v.discount > v.qty * v.unitPrice) fail('Discount cannot exceed the order subtotal', { discount: 'Too high' });
  },
  validateAllocation(v, ex) {
    const o = ds.get('salesOrders', v.orderId); if (!o) fail('Select an order', { orderId: 'Order required' });
    if (!CONFIRMED.includes(o.status)) fail(`Order ${o.id} is ${o.status}; only confirmed orders can receive allocations`, { orderId: 'Order not open for allocation' });
    const b = ds.get('productionBatches', v.batchId); if (!b) fail('Select a batch', { batchId: 'Batch required' });
    const s = batchService.summary(b.id); const own = ex && ex.status !== 'Cancelled' && ex.batchId === b.id ? ex.qty : 0;
    if (v.qty > s.saleable + own) fail(`Only ${s.saleable + own} QC-approved saleable plantlets available in ${b.id}`, { qty: `Max ${s.saleable + own}` });
    const others = sum(ds.list('batchAllocations').filter((a) => a.orderId === o.id && a.status !== 'Cancelled' && a.id !== (ex && ex.id)), 'qty');
    if (v.status !== 'Cancelled' && others + v.qty > o.qty) fail(`Allocation exceeds order quantity (${o.qty - others} still unallocated)`, { qty: `Max ${o.qty - others}` });
  },
  dispatchInfo(orderId, allocationId, exId) {
    const o = ds.get('salesOrders', orderId); if (!o) return null;
    const live = ds.list('dispatches').filter((d) => d.orderId === orderId && d.status !== 'Cancelled' && d.id !== exId);
    const done = sum(live.filter((d) => ['Dispatched', 'Delivered'].includes(d.status)), 'qty'), packed = sum(live.filter((d) => d.status === 'Packed'), 'qty');
    const allocated = this.allocated(orderId), remaining = Math.max(0, o.qty - done - packed);
    const al = allocationId ? ds.get('batchAllocations', allocationId) : null;
    const allocUsed = al ? sum(ds.list('dispatches').filter((d) => d.allocationId === al.id && d.status !== 'Cancelled' && d.id !== exId), 'qty') : 0;
    const allocRemaining = al ? Math.max(0, al.qty - allocUsed) : 0;
    return { ordered: o.qty, allocated, done, packed, remaining, allocQty: al ? al.qty : 0, allocRemaining, suggest: al ? Math.min(remaining, allocRemaining) : Math.min(remaining, allocated - done - packed) };
  },
  allocInfo(orderId, batchId, exId) {
    const o = ds.get('salesOrders', orderId); const ex = exId ? ds.get('batchAllocations', exId) : null;
    const others = o ? sum(ds.list('batchAllocations').filter((a) => a.orderId === orderId && a.status !== 'Cancelled' && a.id !== exId), 'qty') : 0;
    const remaining = o ? Math.max(0, o.qty - others) : 0;
    let b = null; if (batchId) { const sm = batchService.summary(batchId); const own = ex && ex.status !== 'Cancelled' && ex.batchId === batchId ? ex.qty : 0; b = { id: batchId, variety: (sm.batch || {}).variety, stage: sm.stage, approved: sm.approvedTotal, dispatched: sm.dispatched, reserved: sm.reserved - own, saleable: sm.saleable + own }; }
    return { order: o, ordered: o ? o.qty : 0, allocated: others, remaining, batch: b, suggest: o && b ? Math.min(remaining, b.saleable) : 0 };
  },
  validateDispatch(v, ex) {
    const al = ds.get('batchAllocations', v.allocationId); if (!al) fail('Select a batch allocation', { allocationId: 'Allocation required' });
    if (al.status === 'Cancelled') fail('Allocation is cancelled');
    const other = sum(ds.list('dispatches').filter((d) => d.allocationId === al.id && d.status !== 'Cancelled' && d.id !== (ex && ex.id)), 'qty');
    if (v.qty > al.qty - other) fail(`Dispatch exceeds allocated quantity (${al.qty - other} remaining on this allocation)`, { qty: `Max ${al.qty - other}` });
  },
  confirmDispatch(id) {
    const d = ds.get('dispatches', id); if (d.status !== 'Packed') fail('Only packed dispatches can be confirmed');
    if (!d.transporter || !d.dispatchDate) fail('Transporter and dispatch date are required to confirm dispatch');
    const al = ds.get('batchAllocations', d.allocationId); if (!al || al.status === 'Cancelled') fail('Allocation is not active');
    const s = batchService.summary(al.batchId); if (s.onHandApproved < d.qty) fail('Insufficient QC-approved stock in batch');
    ds.update('dispatches', id, { status: 'Dispatched' }, { summary: `Dispatch confirmed (${d.qty} plantlets)` });
    ds.create('stockMovements', { date: d.dispatchDate, itemType: 'Plantlet', itemId: al.batchId, type: 'Dispatch', qty: d.qty, fromLocationId: 'LOC-011', toLocationId: '', reference: d.id, remarks: 'Order ' + d.orderId, createdBy: authService.currentUser().id }, { silent: true });
    this.sync(d.orderId); batchService.sync(al.batchId);
  },
  markDelivered(id) { const d = ds.get('dispatches', id); if (d.status !== 'Dispatched') fail('Only dispatched consignments can be marked delivered'); ds.update('dispatches', id, { status: 'Delivered', deliveredDate: ds.today(), pod: d.pod || 'Delivery confirmed' }, { summary: 'Delivery confirmed' }); this.sync(d.orderId); },
};
export { inventoryService };
