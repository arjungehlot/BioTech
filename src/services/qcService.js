import { dataService as ds } from './dataService';
import { batchService } from './batchService';
import { authService } from './authService';
import { fail } from './validationService';

export const qcService = {
  canApprove() { return authService.can('qc', 'approve'); },
  release(id) {
    if (!this.canApprove()) fail('Your role is not authorised to approve QC release');
    const q = ds.get('qcInspections', id); if (q.released) fail('Inspection already finalised');
    if (!(q.lotQty > 0)) fail('Lot quantity is missing');
    if ((q.acceptedQty || 0) + (q.rejectedQty || 0) !== q.lotQty) fail(`Accepted (${q.acceptedQty || 0}) + Rejected (${q.rejectedQty || 0}) must equal the lot quantity (${q.lotQty}) before approval`);
    if (q.documentationStatus !== 'Complete') fail('Documentation must be marked Complete before release');
    const user = authService.currentUser();
    const status = q.acceptedQty === 0 ? 'Rejected' : q.rejectedQty > 0 ? 'Partially Approved' : 'Approved';
    ds.update('qcInspections', id, { approvalStatus: status, released: true, approvedById: user.employeeId || '', approvedDate: ds.today(), result: status === 'Rejected' ? 'Fail' : q.rejectedQty ? 'Conditional Pass' : 'Pass' }, { summary: `QC ${status}: ${q.acceptedQty} accepted, ${q.rejectedQty} rejected` });
    if (q.acceptedQty > 0) ds.create('stockMovements', { date: ds.today(), itemType: 'Plantlet', itemId: q.batchId, type: 'QC Release', qty: q.acceptedQty, fromLocationId: '', toLocationId: 'LOC-011', reference: q.id, remarks: 'Released to saleable stock', createdBy: user.id }, { silent: true });
    batchService.sync(q.batchId);
  },
  reject(id) {
    if (!this.canApprove()) fail('Your role is not authorised to approve QC release');
    const q = ds.get('qcInspections', id); if (q.released) fail('Inspection already finalised');
    ds.update('qcInspections', id, { acceptedQty: 0, rejectedQty: q.lotQty, approvalStatus: 'Rejected', result: 'Fail', released: true, approvedDate: ds.today(), approvedById: authService.currentUser().employeeId || '' }, { summary: 'Lot rejected by QC' });
    batchService.sync(q.batchId);
  },
  hold(id) { const q = ds.get('qcInspections', id); if (q.released) fail('Inspection already finalised'); ds.update('qcInspections', id, { approvalStatus: 'On Hold' }, { summary: 'Placed on hold' }); },
  start(id) { ds.update('qcInspections', id, { approvalStatus: 'Inspection in Progress' }, { summary: 'Inspection started' }); },
};
