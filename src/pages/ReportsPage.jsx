import { useMemo, useState } from 'react';
import { BarChart3, Printer } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import PageHeader from '../components/layout/PageHeader';
import DataTable from '../components/table/DataTable';
import { AccessDenied } from '../components/crud/EntityPage';
import { reportById } from '../config/reports';
import { dataService as ds } from '../services/dataService';
import { useDb, usePerm } from '../context/hooks';
import { compact } from '../lib/format';

const COL = ['#2a9d62', '#1f2f52', '#4a90e2', '#f59e42', '#8b7ee8'];
export default function ReportsPage({ id }) {
  const def = reportById(id); const v = useDb(); const can = usePerm();
  const [f, setF] = useState({ from: '', to: '', batch: '', variety: '', department: '', status: '' });
  const set = (k, x) => setF((s) => ({ ...s, [k]: x }));
  const base = useMemo(() => (def ? def.rows(f) : []), [def, v, def && def.needsRange ? f.from + f.to + f.department : '']); // eslint-disable-line
  const sf = def && (def.statusField || 'status');
  const rows = useMemo(() => base.filter((r) => def.autoFilter === false || ((!f.from || !r.date || r.date >= f.from) && (!f.to || !r.date || r.date <= f.to) && (!f.batch || r.batchId === f.batch) && (!f.variety || r.variety === f.variety) && (!f.department || r.department === f.department) && (!f.status || r[sf] === f.status))), [base, f, def, sf]);
  if (!def) return <div className="card p-8 text-center text-sm">Report not found.</div>;
  if (!can('reports', 'view')) return <AccessDenied />;
  const statuses = [...new Set(base.map((r) => r[sf]).filter(Boolean))]; const hasDate = base.some((r) => r.date) || def.needsRange; const hasBatch = base.some((r) => r.batchId); const hasVar = base.some((r) => r.variety); const hasDept = base.some((r) => r.department); const auto = def.autoFilter !== false;
  const chartData = def.chart ? rows.slice(0, 24).map((r) => ({ ...r, __x: String(r[def.chart.x] ?? '').slice(-14) })) : null;
  const clear = () => setF({ from: '', to: '', batch: '', variety: '', department: '', status: '' });
  return (
    <div className="space-y-3">
      <PageHeader title={def.title} description={def.description} icon={BarChart3}><button className="btn-outline no-print" onClick={() => window.print()}><Printer size={13} />Print</button></PageHeader>
      <div className="card p-2.5 flex flex-wrap items-end gap-2 no-print">
        {hasDate && <><div><label className="label">From</label><input type="date" className="input !w-[136px]" value={f.from} onChange={(e) => set('from', e.target.value)} /></div><div><label className="label">To</label><input type="date" className="input !w-[136px]" value={f.to} onChange={(e) => set('to', e.target.value)} /></div></>}
        {auto && hasBatch && <div><label className="label">Batch</label><select className="input !w-36" value={f.batch} onChange={(e) => set('batch', e.target.value)}><option value="">All batches</option>{ds.list('productionBatches').map((b) => <option key={b.id}>{b.id}</option>)}</select></div>}
        {auto && hasVar && <div><label className="label">Variety</label><select className="input !w-36" value={f.variety} onChange={(e) => set('variety', e.target.value)}><option value="">All varieties</option>{[...new Set(base.map((r) => r.variety).filter(Boolean))].map((x) => <option key={x}>{x}</option>)}</select></div>}
        {(hasDept || def.id === 'attendance') && <div><label className="label">Department</label><select className="input !w-40" value={f.department} onChange={(e) => set('department', e.target.value)}><option value="">All departments</option>{ds.list('departments').map((d) => <option key={d.id}>{d.name}</option>)}</select></div>}
        {auto && statuses.length > 0 && <div><label className="label">Status</label><select className="input !w-40" value={f.status} onChange={(e) => set('status', e.target.value)}><option value="">All</option>{statuses.map((x) => <option key={x}>{x}</option>)}</select></div>}
        <button className="btn-ghost" onClick={clear}>Reset filters</button>
        <span className="ml-auto text-xs text-slate-500">{rows.length} rows</span>
      </div>
      {chartData && chartData.length > 0 && (
        <div className="card p-3"><div className="h-[220px]"><ResponsiveContainer><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" /><XAxis dataKey="__x" tick={{ fontSize: 10 }} interval={0} angle={chartData.length > 8 ? -25 : 0} textAnchor={chartData.length > 8 ? 'end' : 'middle'} height={chartData.length > 8 ? 48 : 24} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11 }} tickFormatter={compact} axisLine={false} tickLine={false} width={44} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 10 }} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />{def.chart.ys.map((y, i) => <Bar key={y} dataKey={y} name={(def.columns.find((c) => c.key === y) || {}).label || y} fill={COL[i % COL.length]} radius={[3, 3, 0, 0]} />)}</BarChart></ResponsiveContainer></div></div>
      )}
      <DataTable columns={def.columns} data={rows.map((r, i) => ({ ...r, id: r.id ?? String(i) }))} exportName={def.title} footerTotals={def.totals} />
    </div>
  );
}
