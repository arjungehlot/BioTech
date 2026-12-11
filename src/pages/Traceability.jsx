import { useMemo, useState } from 'react';
import PageHeader from '../components/layout/PageHeader';
import DataTable from '../components/table/DataTable';
import Combobox from '../components/ui/Combobox';
import { reportService } from '../services/reportService';
import { dataService as ds } from '../services/dataService';
import { useDb } from '../context/hooks';
import { num } from '../lib/format';
import { GitBranch } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Traceability() {
  const v = useDb(); const batches = ds.list('productionBatches'); const [bid, setBid] = useState(batches[0] ? batches[0].id : '');
  const rows = useMemo(() => (bid ? reportService.traceability(bid).map((r, i) => ({ ...r, id: r.id || i })) : []), [bid, v]); // eslint-disable-line
  const cols = [{ key: 'orderId', label: 'Order', type: 'mono' }, { key: 'customer', label: 'Customer' }, { key: 'village', label: 'Village' }, { key: 'district', label: 'District' }, { key: 'mobile', label: 'Mobile' }, { key: 'qty', label: 'Quantity', type: 'number' }, { key: 'dispatchDate', label: 'Dispatch Date', type: 'date' }, { key: 'lrNo', label: 'LR No.' }, { key: 'status', label: 'Status', type: 'status' }];
  return (
    <div>
      <PageHeader title="Batch Traceability Report" description="Select a batch to see exactly which customers received plantlets from it." icon={GitBranch}>{bid && <Link className="btn-outline" to={`/batches/${bid}`}>Open batch journey</Link>}</PageHeader>
      <div className="card p-3 mb-3 flex items-center gap-3 max-w-xl"><label className="label !mb-0 shrink-0">Batch</label><div className="flex-1"><Combobox value={bid} onChange={setBid} clearable={false} options={batches.map((b) => ({ value: b.id, label: b.id, sub: `${b.stage} · ${b.variety}` }))} /></div></div>
      <DataTable columns={cols} data={rows} exportName={`traceability-${bid}`} emptyText="No allocations or dispatches for this batch" footerTotals={(r) => ({ qty: num(r.reduce((s, x) => s + x.qty, 0)) })} />
    </div>
  );
}
