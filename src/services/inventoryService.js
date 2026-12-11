import { poItems } from '../lib/po';
import { dataService as ds } from './dataService';
import { batchService } from './batchService';
import { fail } from './validationService';
import { round2 } from '../lib/format';

export const MOVEMENT_EFFECT = { 'Opening Balance': 1, Inward: 1, 'QC Release': 1, Outward: -1, Consumption: -1, Dispatch: -1, Adjustment: 0, Transfer: 0, Reserve: 0 };
const lotsOf = (mid) => ds.list('inventory').filter((l) => l.materialId === mid && l.qty > 0);
const syncMaterial = (mid) => { const total = round2(ds.list('inventory').filter((l) => l.materialId === mid).reduce((s, l) => s + l.qty, 0)); ds.update('rawMaterials', mid, { currentStock: total }, { silent: true }); };

function deduct(mid, qty, locationId) {
  let left = qty; const lots = lotsOf(mid).filter((l) => !locationId || l.locationId === locationId).sort((a, b) => (a.expiryDate || '9999').localeCompare(b.expiryDate || '9999'));
  const taken = [];
  for (const l of lots) { if (left <= 0) break; const t = Math.min(l.qty, left); ds.update('inventory', l.id, { qty: round2(l.qty - t) }, { silent: true }); taken.push({ lot: l, qty: t }); left = round2(left - t); }
  if (left > 0.0001) fail('Insufficient stock' + (locationId ? ' at the selected location' : ''));
  return taken;
}

export const inventoryService = {
  materialStock(mid) { return round2(ds.list('inventory').filter((l) => l.materialId === mid).reduce((s, l) => s + l.qty, 0)); },
  stockAt(mid, loc) { return round2(lotsOf(mid).filter((l) => l.locationId === loc).reduce((s, l) => s + l.qty, 0)); },
  // validate a new material movement before saving
  validateMovement(v) {
    if (v.itemType !== 'Material') return;
    const m = ds.get('rawMaterials', v.itemId); if (!m) fail('Select a material', { itemId: 'Material required' });
    const q = Number(v.qty); if (!q || (v.type !== 'Adjustment' && q < 0)) fail('Enter a valid quantity', { qty: 'Invalid quantity' });
    const cur = this.materialStock(m.id);
    if (['Outward', 'Consumption'].includes(v.type) && q > cur + 0.0001) fail(`Insufficient stock: only ${cur} ${m.unit} available`, { qty: `Max ${cur}` });
    if (v.type === 'Adjustment' && q < 0 && -q > cur + 0.0001) fail(`Adjustment would make stock negative (available ${cur})`, { qty: 'Would go negative' });
    if (v.type === 'Transfer') { if (!v.fromLocationId || !v.toLocationId) fail('Select source and destination locations', { fromLocationId: 'Required', toLocationId: 'Required' }); if (v.fromLocationId === v.toLocationId) fail('Source and destination must differ', { toLocationId: 'Must differ' }); if (q > this.stockAt(m.id, v.fromLocationId) + 0.0001) fail(`Only ${this.stockAt(m.id, v.fromLocationId)} ${m.unit} at source location`, { qty: 'Exceeds source stock' }); }
    if (v.type === 'Inward' && !v.toLocationId) fail('Select a storage location', { toLocationId: 'Required' });
  },
  applyMovement(v) {
    if (v.itemType !== 'Material') return;
    const m = ds.get('rawMaterials', v.itemId); const q = Number(v.qty);
    if (['Inward', 'Opening Balance'].includes(v.type) || (v.type === 'Adjustment' && q > 0)) ds.create('inventory', { materialId: m.id, lotNo: v.lotNo || (v.type === 'Adjustment' ? 'ADJ-' + v.date : 'LOT-' + v.date), receivedDate: v.date, expiryDate: v.expiryDate || '', qty: q, locationId: v.toLocationId || m.locationId }, { silent: true });
    else if (v.type === 'Adjustment') deduct(m.id, -q);
    else if (['Outward', 'Consumption'].includes(v.type)) deduct(m.id, q, v.fromLocationId || null);
    else if (v.type === 'Transfer') deduct(m.id, q, v.fromLocationId).forEach((t) => ds.create('inventory', { materialId: m.id, lotNo: t.lot.lotNo, receivedDate: t.lot.receivedDate, expiryDate: t.lot.expiryDate, qty: t.qty, locationId: v.toLocationId }, { silent: true }));
    syncMaterial(m.id);
  },
  postMovement(v) { this.validateMovement(v); const rec = ds.create('stockMovements', { createdBy: '', ...v }); this.applyMovement(rec); return rec; },
  // GRN completion -> stock inward
  completeGrn(grnId) {
    const g = ds.get('goodsReceipts', grnId); if (!g) fail('GRN not found'); if (g.status === 'Completed') fail('GRN already completed');
    const po = ds.get('purchaseOrders', g.poId); if (!po) fail('Linked purchase order not found');
    if (po.approvalStatus !== 'Approved') fail('Purchase order is not approved');
    const matId = g.materialId || po.materialId; const item = poItems(po).find((i) => i.materialId === matId); if (!item) fail('This material is not on the purchase order');
    const recvd = (id) => ds.list('goodsReceipts').filter((x) => x.poId === po.id && x.status === 'Completed' && (x.materialId || po.materialId) === id).reduce((s, x) => s + x.receivedQty, 0);
    const already = recvd(matId);
    if (already + g.receivedQty > item.qty * 1.05 + 0.0001) fail(`Receipt exceeds ordered quantity (ordered ${item.qty}, already received ${already})`);
    this.postMovement({ date: g.date, itemType: 'Material', itemId: matId, type: 'Inward', qty: g.receivedQty, toLocationId: g.locationId, fromLocationId: '', reference: g.id, remarks: 'GRN receipt', lotNo: g.lotNo, expiryDate: g.expiryDate });
    ds.update('goodsReceipts', g.id, { status: 'Completed', materialId: matId });
    const items = poItems(po); const all = items.every((i) => recvd(i.materialId) >= i.qty - 0.0001);
    ds.update('purchaseOrders', po.id, { receiptStatus: all ? 'Received' : 'Partially Received' }, { silent: true });
  },
  // ---- plantlet stock views ----
  plantletStock() {
    return ds.list('productionBatches').map((b) => { const s = batchService.summary(b.id); return { id: b.id, batchId: b.id, variety: b.variety, stage: b.stage, wip: s.wip, hardening: s.hardening, qcPending: s.qcPending, qcApproved: s.onHandApproved, reserved: s.reserved, saleable: s.saleable, dispatched: s.dispatched, rejected: s.rejected }; });
  },
  totalSaleable() { return this.plantletStock().reduce((s, r) => s + r.saleable, 0); },
  lowStock() { return ds.list('rawMaterials').filter((m) => m.status === 'Active' && m.currentStock < m.minStock); },
  expiring(days = 60) { const lim = new Date(Date.now() + days * 864e5).toISOString().slice(0, 10); return ds.list('inventory').filter((l) => l.qty > 0 && l.expiryDate && l.expiryDate <= lim); },
  valuation() { return ds.list('rawMaterials').map((m) => ({ ...m, value: round2(m.currentStock * m.price) })); },
  ledger() {
    const bal = {}; const rows = [...ds.list('stockMovements')].sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id));
    return rows.map((m) => { const k = m.itemType + m.itemId; const eff = m.type === 'Adjustment' ? Number(m.qty) : (MOVEMENT_EFFECT[m.type] || 0) * Number(m.qty); bal[k] = round2((bal[k] || 0) + eff); return { ...m, effect: eff, balance: bal[k] }; });
  },
};
