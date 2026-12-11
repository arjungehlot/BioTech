// Batch traceability, quantity reconciliation and stage validation.
import { dataService as ds } from './dataService';
import { fail } from './validationService';
import { round2 } from '../lib/format';

const sum = (a, k) => a.reduce((s, r) => s + (Number(r[k]) || 0), 0);
export const STAGES = ['Registered', 'Initiation', 'Multiplication', 'Rooting', 'Primary Hardening', 'Secondary Hardening', 'QC', 'Saleable', 'Completed'];

// ex = { name, id } record to exclude when validating an edit
function rows(name, batchId, ex) { return ds.list(name).filter((r) => r.batchId === batchId && !(ex && ex.name === name && ex.id === r.id)); }

export const batchService = {
  summary(batchId, ex) {
    const batch = ds.get('productionBatches', batchId);
    const inits = rows('cultureInitiation', batchId, ex);
    const mults = rows('multiplicationCycles', batchId, ex).sort((a, b) => a.cycleNo - b.cycleNo);
    const roots = rows('rootingRecords', batchId, ex);
    const prims = rows('primaryHardening', batchId, ex);
    const secs = rows('secondaryHardening', batchId, ex);
    const qcs = rows('qcInspections', batchId, ex);
    const allocs = rows('batchAllocations', batchId, ex).filter((a) => a.status !== 'Cancelled');
    const disp = rows('dispatches', batchId, ex).filter((d) => ['Dispatched', 'Delivered'].includes(d.status));
    const initCulture = sum(inits, 'cultureQty');
    const lastHealthy = mults.length ? mults[mults.length - 1].healthyQty : initCulture;
    const cultureAvailable = Math.max(0, lastHealthy - sum(roots, 'cultureQty'));
    const rootedAwaiting = Math.max(0, sum(roots, 'readyQty') - sum(prims, 'initialQty'));
    const primaryActive = Math.max(0, sum(prims, 'survivingQty') - sum(secs, 'initialQty'));
    const secondaryActive = Math.max(0, sum(secs, 'survivingQty') - sum(qcs, 'lotQty'));
    const qcPending = sum(qcs.filter((q) => !q.released), 'lotQty');
    const released = qcs.filter((q) => q.released);
    const approvedTotal = sum(released, 'acceptedQty');
    const dispatched = sum(disp, 'qty');
    const dispatchedByAlloc = (id) => sum(disp.filter((d) => d.allocationId === id), 'qty');
    const reserved = allocs.reduce((s, a) => s + Math.max(0, a.qty - dispatchedByAlloc(a.id)), 0);
    const onHandApproved = approvedTotal - dispatched;
    const saleable = Math.max(0, approvedTotal - dispatched - reserved);
    const qcRejected = sum(released, 'rejectedQty');
    const rejected = sum(roots, 'rejectedQty') + (sum(roots, 'rootedQty') - sum(roots, 'readyQty')) + sum(prims, 'mortalityQty') + sum(secs, 'mortalityQty') + qcRejected;
    const contamination = sum(inits, 'explantQty') - initCulture + sum(mults, 'contaminationQty');
    const totalQty = cultureAvailable + rootedAwaiting + primaryActive + secondaryActive + qcPending + onHandApproved;
    let stage = 'Registered';
    if (released.length && approvedTotal > 0) stage = totalQty - onHandApproved === 0 && onHandApproved <= 0 ? 'Completed' : 'Saleable';
    else if (qcs.length) stage = 'QC'; else if (secs.length) stage = 'Secondary Hardening'; else if (prims.length) stage = 'Primary Hardening';
    else if (roots.length) stage = 'Rooting'; else if (mults.length) stage = 'Multiplication'; else if (inits.length) stage = 'Initiation';
    return { batch, inits, mults, roots, prims, secs, qcs, allocs, disp, initCulture, lastHealthy, cultureAvailable, rootedAwaiting, primaryActive, secondaryActive, qcPending, approvedTotal, dispatched, reserved, onHandApproved, saleable, rejected, contamination, totalQty, stage, wip: cultureAvailable + rootedAwaiting, hardening: primaryActive + secondaryActive };
  },
  sync(batchId) {
    if (!batchId || !ds.get('productionBatches', batchId)) return;
    const s = this.summary(batchId); const b = s.batch;
    const rootingDate = s.roots.length ? s.roots.map((r) => r.completionDate || r.transferDate).sort().pop() : '';
    let status = b.status; if (s.stage === 'Completed') status = 'Completed'; else if (b.status === 'Completed') status = 'Active';
    ds.update('productionBatches', batchId, { stage: s.stage, totalQty: s.totalQty, rejectedQty: s.rejected, contaminationQty: s.contamination, rootingDate, status }, { silent: true });
  },
  syncAll() { ds.list('productionBatches').forEach((b) => this.sync(b.id)); },
  reconciliation(batchId) {
    const s = this.summary(batchId); const r = [];
    const explQty = sum(s.inits, 'explantQty');
    r.push({ stage: 'Explant → Culture Initiation', input: explQty, rejected: explQty - s.initCulture, output: s.initCulture, remaining: 0 });
    s.mults.forEach((m) => r.push({ stage: `Multiplication Cycle ${m.cycleNo}`, input: m.previousQty, gain: m.newQty - m.previousQty, rejected: m.contaminationQty, output: m.healthyQty, remaining: 0 }));
    const rootIn = sum(s.roots, 'cultureQty');
    if (s.roots.length) r.push({ stage: 'Rooting', input: rootIn, rejected: sum(s.roots, 'rejectedQty') + (sum(s.roots, 'rootedQty') - sum(s.roots, 'readyQty')), output: sum(s.roots, 'readyQty'), remaining: s.cultureAvailable });
    if (s.prims.length) r.push({ stage: 'Primary Hardening', input: sum(s.prims, 'initialQty'), rejected: sum(s.prims, 'mortalityQty'), output: sum(s.secs, 'initialQty'), remaining: s.primaryActive });
    if (s.secs.length) r.push({ stage: 'Secondary Hardening', input: sum(s.secs, 'initialQty'), rejected: sum(s.secs, 'mortalityQty'), output: sum(s.qcs, 'lotQty'), remaining: s.secondaryActive });
    if (s.qcs.length) r.push({ stage: 'Quality Control', input: sum(s.qcs, 'lotQty'), rejected: sum(s.qcs.filter((q) => q.released), 'rejectedQty'), output: s.approvedTotal, remaining: s.qcPending });
    if (s.approvedTotal) r.push({ stage: 'Saleable → Dispatch', input: s.approvedTotal, rejected: 0, output: s.dispatched, remaining: s.reserved + s.saleable });
    return r.map((x) => ({ ...x, check: round2((x.input || 0) + (x.gain || 0) - (x.rejected || 0) - (x.output || 0) - (x.remaining || 0)) }));
  },
  // ---- stage validation (throws ValidationError) ----
  needBatch(batchId) { const b = ds.get('productionBatches', batchId); if (!b) fail('Select a valid production batch', { batchId: 'Batch is required' }); if (['Terminated', 'On Hold'].includes(b.status)) fail(`Batch ${b.id} is ${b.status}; cannot advance stages`); return b; },
  validateBatch(v) {
    const mp = ds.get('motherPlants', v.motherPlantId); if (!mp) fail('Mother plant not found', { motherPlantId: 'Select a mother plant' });
    if (mp.selectionStatus !== 'Approved') fail(`Mother plant ${mp.id} is not approved for selection (status: ${mp.selectionStatus})`, { motherPlantId: 'Mother plant must be Approved' });
    const ex = ds.get('explantCollections', v.explantId); if (!ex) fail('Explant collection is required', { explantId: 'Select an explant collection' });
    if (ex.motherPlantId !== v.motherPlantId) fail('Explant collection does not belong to the selected mother plant', { explantId: 'Mismatch with mother plant' });
    if (ds.list('productionBatches').some((b) => b.explantId === v.explantId && b.id !== v.id)) fail('This explant collection is already linked to another batch', { explantId: 'Already used' });
  },
  validateInitiation(v, ex) {
    this.needBatch(v.batchId); const b = ds.get('productionBatches', v.batchId); const e = ds.get('explantCollections', b.explantId);
    if (ds.list('cultureInitiation').some((i) => i.batchId === v.batchId && i.id !== (ex && ex.id))) fail('Initiation already recorded for this batch', { batchId: 'Already initiated' });
    if (v.explantQty > e.quantity) fail(`Explant quantity exceeds collected quantity (${e.quantity})`, { explantQty: `Max ${e.quantity}` });
    if (v.cultureQty > v.explantQty) fail('Culture quantity cannot exceed explant quantity', { cultureQty: 'Cannot exceed explants' });
  },
  validateMultiplication(v, ex) {
    this.needBatch(v.batchId); const s = this.summary(v.batchId, ex && { name: 'multiplicationCycles', id: ex.id });
    if (!s.inits.length) fail('Culture initiation must be recorded before multiplication', { batchId: 'Initiation missing' });
    if (s.roots.length && !ex) { /* allowed: further cycles on remaining cultures */ }
    if (v.previousQty > s.cultureAvailable) fail(`Previous quantity exceeds available culture quantity (${s.cultureAvailable})`, { previousQty: `Max ${s.cultureAvailable}` });
    if (v.contaminationQty > v.newQty) fail('Contamination cannot exceed new culture quantity', { contaminationQty: 'Too high' });
  },
  validateRooting(v, ex) {
    this.needBatch(v.batchId); const s = this.summary(v.batchId, ex && { name: 'rootingRecords', id: ex.id });
    if (!s.inits.length) fail('Initiation missing for this batch', { batchId: 'Initiation missing' });
    if (v.cultureQty > s.cultureAvailable) fail(`Culture quantity exceeds available quantity (${s.cultureAvailable})`, { cultureQty: `Max ${s.cultureAvailable}` });
    if (v.rootedQty > v.cultureQty) fail('Rooted quantity cannot exceed culture quantity', { rootedQty: 'Cannot exceed culture qty' });
    if (v.readyQty > v.rootedQty) fail('Ready-for-hardening quantity cannot exceed rooted quantity', { readyQty: 'Cannot exceed rooted qty' });
  },
  validatePrimary(v, ex) {
    const r = ds.get('rootingRecords', v.rootingId); if (!r) fail('Select a completed rooting record', { rootingId: 'Rooting record required' });
    this.needBatch(r.batchId);
    const used = ds.list('primaryHardening').filter((p) => p.rootingId === r.id && p.id !== (ex && ex.id)).reduce((s, p) => s + p.initialQty, 0);
    if (v.initialQty > r.readyQty - used) fail(`Initial quantity exceeds rooted plantlets available for transfer (${r.readyQty - used})`, { initialQty: `Max ${r.readyQty - used}` });
    if (v.mortalityQty > v.initialQty) fail('Mortality cannot exceed initial quantity', { mortalityQty: 'Too high' });
  },
  validateSecondary(v, ex) {
    const p = ds.get('primaryHardening', v.primaryId); if (!p) fail('Select a primary hardening record', { primaryId: 'Primary record required' });
    this.needBatch(p.batchId);
    const used = ds.list('secondaryHardening').filter((s) => s.primaryId === p.id && s.id !== (ex && ex.id)).reduce((s, x) => s + x.initialQty, 0);
    if (v.initialQty > p.survivingQty - used) fail(`Transfer quantity exceeds surviving primary plantlets available (${p.survivingQty - used})`, { initialQty: `Max ${p.survivingQty - used}` });
    if (v.mortalityQty > v.initialQty) fail('Mortality cannot exceed initial quantity', { mortalityQty: 'Too high' });
  },
  validateQc(v, ex) {
    const sh = ds.get('secondaryHardening', v.secondaryId); if (!sh) fail('Select a secondary hardening record', { secondaryId: 'Secondary record required' });
    const used = ds.list('qcInspections').filter((q) => q.secondaryId === sh.id && q.id !== (ex && ex.id)).reduce((s, q) => s + q.lotQty, 0);
    if (v.lotQty > sh.survivingQty - used) fail(`Lot quantity exceeds surviving secondary plantlets available (${sh.survivingQty - used})`, { lotQty: `Max ${sh.survivingQty - used}` });
    if ((v.acceptedQty || 0) + (v.rejectedQty || 0) > v.lotQty) fail('Accepted + rejected quantity cannot exceed lot quantity', { acceptedQty: 'Exceeds lot' });
  },
};
