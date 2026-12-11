import { useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import PageHeader from '../layout/PageHeader';
import DataTable from '../table/DataTable';
import { useDb, usePerm } from '../../context/hooks';
import { AccessDenied } from './EntityPage';

// Read-only computed list: def = {title, description, group, columns, rows(filters), statusField, dateField, totals, filtersUi}
export default function ViewPage({ def, extra }) {
  const version = useDb(); const can = usePerm(); const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  useEffect(() => { setLoading(true); setStatus(''); setFrom(''); setTo(''); const t = setTimeout(() => setLoading(false), 140); return () => clearTimeout(t); }, [def.key]);
  const all = useMemo(() => def.rows(), [def, version]); // eslint-disable-line
  const statusOptions = useMemo(() => (def.statusField ? [...new Set(all.map((r) => r[def.statusField]).filter(Boolean))] : []), [all, def]);
  const data = useMemo(() => all.filter((r) => (!status || r[def.statusField] === status) && (!from || (r[def.dateField] || '') >= from) && (!to || (r[def.dateField] || '') <= to)), [all, status, from, to, def]);
  if (!can(def.group || 'overview', 'view')) return <AccessDenied />;
  return (
    <div>
      <PageHeader title={def.title} description={def.description} icon={def.icon}>{extra}<button className="btn-outline no-print" onClick={() => window.print()}><Printer size={13} />Print</button></PageHeader>
      <DataTable columns={def.columns} data={data.map((r, i) => ({ id: r.id ?? String(i), ...r }))} loading={loading} exportName={def.title} footerTotals={def.totals} onRowClick={def.onRow}
        filters={<>
          {def.statusField && <select className="input !w-40" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{statusOptions.map((s) => <option key={s}>{s}</option>)}</select>}
          {def.dateField && <div className="flex items-center gap-1.5"><input type="date" className="input !w-[132px]" value={from} onChange={(e) => setFrom(e.target.value)} /><span className="text-slate-400 text-xs">to</span><input type="date" className="input !w-[132px]" value={to} onChange={(e) => setTo(e.target.value)} /></div>}
        </>} />
    </div>
  );
}
