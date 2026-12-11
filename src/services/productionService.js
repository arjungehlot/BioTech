// compute helpers for stage records (derived fields) + post-save synchronisation
import { dataService as ds } from './dataService';
import { batchService } from './batchService';
import { round2, safeDiv } from '../lib/format';

export const productionService = {
  computeInitiation(v) { const b = ds.get('productionBatches', v.batchId); return { motherPlantId: b ? b.motherPlantId : v.motherPlantId }; },
  computeMultiplication(v, ex) {
    const cycleNo = ex ? ex.cycleNo : ds.list('multiplicationCycles').filter((m) => m.batchId === v.batchId).length + 1;
    return { cycleNo, ratio: round2(safeDiv(v.newQty, v.previousQty)), healthyQty: (v.newQty || 0) - (v.contaminationQty || 0) };
  },
  computeRooting(v) { return { rejectedQty: (v.cultureQty || 0) - (v.rootedQty || 0), successRate: round2(safeDiv(v.rootedQty, v.cultureQty) * 100), readyQty: v.readyQty === undefined || v.readyQty === '' ? v.rootedQty : v.readyQty }; },
  computeHardening(v) { const surv = (v.initialQty || 0) - (v.mortalityQty || 0); return { survivingQty: surv, survivalRate: round2(safeDiv(surv, v.initialQty) * 100), mortalityRate: round2(safeDiv(v.mortalityQty, v.initialQty) * 100) }; },
  primaryBatch(v) { const r = ds.get('rootingRecords', v.rootingId); return r ? { batchId: r.batchId } : {}; },
  secondaryBatch(v) { const p = ds.get('primaryHardening', v.primaryId); return p ? { batchId: p.batchId } : {}; },
  qcBatch(v) { const s = ds.get('secondaryHardening', v.secondaryId); return s ? { batchId: s.batchId } : {}; },
  // daily activity log: mortality adjusts parent record
  applyActivity(a, sign = 1) {
    if (!a.mortalityQty) return; const coll = a.stage === 'Primary' ? 'primaryHardening' : 'secondaryHardening'; const rec = ds.get(coll, a.recordId); if (!rec) return;
    const mort = Math.max(0, (rec.mortalityQty || 0) + sign * a.mortalityQty); const c = this.computeHardening({ ...rec, mortalityQty: mort });
    ds.update(coll, rec.id, { mortalityQty: mort, ...c }, { silent: true }); batchService.sync(rec.batchId);
  },
  validateActivity(v) {
    const coll = v.stage === 'Primary' ? 'primaryHardening' : 'secondaryHardening'; const rec = ds.get(coll, v.recordId);
    if (!rec) throw new Error('Select the hardening record'); if (v.mortalityQty > rec.survivingQty) throw new Error(`Mortality exceeds surviving plantlets (${rec.survivingQty})`);
  },
};
