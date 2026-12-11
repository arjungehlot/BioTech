import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, AlertTriangle, Banknote, Boxes, ClipboardCheck, FlaskConical, Layers, Leaf, PackageCheck, Sprout, TrendingUp, Truck, Users, ShoppingCart, ArrowRight } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from 'recharts';
import PageHeader from '../components/layout/PageHeader';
import KpiCard from '../components/ui/KpiCard';
import Badge from '../components/ui/Badge';
import { reportService, resolveRange, RANGES } from '../services/reportService';
import { dataService as ds } from '../services/dataService';
import { useDb } from '../context/hooks';
import { compact, fmtDate, fmtDateTime, inr, num } from '../lib/format';

const COL = ['#2a9d62', '#1f2f52', '#4a90e2', '#8b7ee8', '#f59e42', '#5cc9a7', '#e5534b'];
const nm = (c, id) => (ds.get(c, id) || {}).name || id;
const tip = { contentStyle: { fontSize: 12, borderRadius: 10, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(16,24,40,.1)' } };
function ChartCard({ title, sub, children, className = '', empty }) {
  return (<motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`card px-3 pt-2 pb-1.5 ${className}`}><div className="mb-1 flex items-baseline gap-2 min-w-0"><h3 className="text-[12.5px] font-semibold text-navy-800 shrink-0">{title}</h3>{sub && <p className="text-[10.5px] text-slate-400 truncate">{sub}</p>}</div><div className="h-[165px]">{empty ? <div className="h-full flex items-center justify-center text-xs text-slate-400">No data for this period</div> : children}</div></motion.div>);
}
function ListCard({ title, to, children, empty }) {
  return (<div className="card flex flex-col"><div className="flex items-center justify-between px-3 py-2 border-b border-slate-100"><h3 className="text-[13px] font-semibold text-navy-800">{title}</h3>{to && <Link to={to} className="text-[11px] text-primary-600 font-medium inline-flex items-center gap-0.5 hover:underline">View all<ArrowRight size={11} /></Link>}</div><ul className="divide-y divide-slate-50 flex-1">{empty ? <li className="px-3 py-6 text-center text-xs text-slate-400">Nothing to show</li> : children}</ul></div>);
}
const Row = ({ to, a, b, right }) => <li><Link to={to} className="flex items-center justify-between gap-2 px-3 py-1 hover:bg-slate-50"><span className="min-w-0"><span className="block text-[12.5px] font-medium text-slate-800 truncate">{a}</span><span className="block text-[11px] text-slate-500 truncate">{b}</span></span><span className="shrink-0 text-[11.5px]">{right}</span></Link></li>;

export default function Dashboard() {
  const version = useDb(); const [rk, setRk] = useState('3m'); const [custom, setCustom] = useState({ from: '', to: '' });
  const range = useMemo(() => resolveRange(rk, custom), [rk, custom]);
  const d = useMemo(() => reportService.dashboard(range), [range, version]); // eslint-disable-line
  const k = d.kpis; const L = d.lists;
  const cards = [
    ['Total Plantlets Produced', num(k.produced.value), Sprout, 'green', '/reports/production', k.produced.change, 'Rooted plantlets in period'],
    ['Active Production Batches', num(k.activeBatches.value), Layers, 'navy', '/batches', null, k.activeBatches.sub],
    ['Plantlets in Primary Hardening', num(k.primary.value), Leaf, 'mint', '/hardening/primary', null, 'Currently in greenhouse'],
    ['Plantlets in Secondary Hardening', num(k.secondary.value), Leaf, 'green', '/hardening/secondary', null, 'Currently in nursery'],
    ['QC Pending Approval', num(k.qcPending.value), ClipboardCheck, 'orange', '/qc/pending', null, k.qcPending.sub],
    ['Available Saleable Stock', num(k.saleable.value), Boxes, 'blue', '/inventory/batch-stock', null, k.saleable.sub],
    ['Pending Customer Orders', num(k.pendingOrders.value), ShoppingCart, 'lavender', '/sales/pending', null, k.pendingOrders.sub],
    ['Monthly Sales', inr(k.sales.value), TrendingUp, 'green', '/reports/sales', k.sales.change, k.sales.sub],
    ['Outstanding Payments', inr(k.outstanding.value), Banknote, 'orange', '/finance/outstanding', null, k.outstanding.sub],
    ['Total Registered Farmers', num(k.farmers.value), Users, 'blue', '/master/customers', k.farmers.change, k.farmers.sub],
  ];
  return (
    <div className="space-y-2">
      <PageHeader title="Management Overview" description={`Live from your ERP data · ${fmtDate(range.from)} – ${fmtDate(range.to)}`} icon={Activity}>
        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5">{RANGES.map(([id, label]) => <button key={id} onClick={() => setRk(id)} className={`px-2 h-6 rounded-md text-[11.5px] font-medium transition ${rk === id ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}>{label}</button>)}</div>
        {rk === 'custom' && <div className="flex items-center gap-1.5"><input type="date" className="input !w-[132px]" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /><span className="text-xs text-slate-400">to</span><input type="date" className="input !w-[132px]" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></div>}
      </PageHeader>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2">{cards.map(([label, value, icon, tint, to, change, sub], i) => <KpiCard key={label} index={i} label={label} value={value} icon={icon} tint={tint} to={to} change={change} sub={sub} />)}</div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-2">
        <ChartCard title="Monthly Production Overview" sub="Healthy cultures, rooted plantlets and hardening starts" className="xl:col-span-2" empty={!d.monthly.some((m) => m.Multiplied || m.Rooted || m.Hardened)}>
          <ResponsiveContainer><BarChart data={d.monthly} barGap={2}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" /><XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11 }} tickFormatter={compact} axisLine={false} tickLine={false} width={40} /><Tooltip {...tip} formatter={(v) => num(v)} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /><Bar dataKey="Multiplied" fill={COL[2]} radius={[3, 3, 0, 0]} /><Bar dataKey="Rooted" fill={COL[0]} radius={[3, 3, 0, 0]} /><Bar dataKey="Hardened" fill={COL[4]} radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Production Stage Distribution" sub="Where plantlets are right now" empty={!d.stage.length}>
          <ResponsiveContainer><PieChart><Pie data={d.stage} dataKey="value" nameKey="name" innerRadius={30} outerRadius={50} paddingAngle={2} cy="38%">{d.stage.map((_, i) => <Cell key={i} fill={COL[i % COL.length]} />)}</Pie><Tooltip {...tip} formatter={(v) => num(v)} /><Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10, lineHeight: "14px" }} /></PieChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Batch-wise Production" sub="Rooted → secondary hardened → QC approved" empty={!d.batchWise.length}>
          <ResponsiveContainer><BarChart data={d.batchWise}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" /><XAxis dataKey="batch" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11 }} tickFormatter={compact} axisLine={false} tickLine={false} width={40} /><Tooltip {...tip} formatter={(v) => num(v)} labelFormatter={(l) => 'Batch …' + l} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /><Bar dataKey="Rooted" fill={COL[1]} radius={[3, 3, 0, 0]} /><Bar dataKey="Hardened" fill={COL[5]} radius={[3, 3, 0, 0]} /><Bar dataKey="Approved" fill={COL[0]} radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Hardening Survival vs Mortality" sub="Primary + secondary, per batch" empty={!d.survival.length}>
          <ResponsiveContainer><BarChart data={d.survival}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" /><XAxis dataKey="batch" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11 }} tickFormatter={compact} axisLine={false} tickLine={false} width={40} /><Tooltip {...tip} formatter={(v) => num(v)} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /><Bar dataKey="Survived" stackId="a" fill={COL[0]} /><Bar dataKey="Mortality" stackId="a" fill={COL[6]} radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Contamination & Rejection Rate" sub="% of gross cultures, per batch" empty={!d.rates.length}>
          <ResponsiveContainer><LineChart data={d.rates}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" /><XAxis dataKey="batch" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11 }} unit="%" axisLine={false} tickLine={false} width={40} /><Tooltip {...tip} formatter={(v) => v + '%'} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /><Line type="monotone" dataKey="Contamination" stroke={COL[4]} strokeWidth={2.5} dot={{ r: 3 }} /><Line type="monotone" dataKey="Rejection" stroke={COL[6]} strokeWidth={2.5} dot={{ r: 3 }} /></LineChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Monthly Sales Performance" sub="Order value vs collections" className="xl:col-span-2" empty={!d.salesM.some((m) => m.Sales || m.Collections)}>
          <ResponsiveContainer><AreaChart data={d.salesM}><defs><linearGradient id="gS" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={COL[0]} stopOpacity={0.35} /><stop offset="95%" stopColor={COL[0]} stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" /><XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => '₹' + compact(v)} axisLine={false} tickLine={false} width={52} /><Tooltip {...tip} formatter={(v) => inr(v)} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /><Area type="monotone" dataKey="Sales" stroke={COL[0]} strokeWidth={2.5} fill="url(#gS)" /><Area type="monotone" dataKey="Collections" stroke={COL[2]} strokeWidth={2} fill="none" /></AreaChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Order Status Distribution" empty={!d.orderStatus.length}>
          <ResponsiveContainer><PieChart><Pie data={d.orderStatus} dataKey="value" nameKey="name" outerRadius={50} paddingAngle={1} cy="38%">{d.orderStatus.map((_, i) => <Cell key={i} fill={COL[i % COL.length]} />)}</Pie><Tooltip {...tip} /><Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10, lineHeight: "14px" }} /></PieChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Inventory Consumption" sub="Material value consumed in period (₹)" empty={!d.consumption.length} className="xl:col-span-3">
          <ResponsiveContainer><BarChart data={d.consumption} layout="vertical"><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eef2f7" /><XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => '₹' + compact(v)} axisLine={false} tickLine={false} /><YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={140} axisLine={false} tickLine={false} /><Tooltip {...tip} formatter={(v) => inr(v)} /><Bar dataKey="Value" fill={COL[1]} radius={[0, 3, 3, 0]} barSize={14} /></BarChart></ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
        <ListCard title="Recent Production Batches" to="/batches" empty={!L.recentBatches.length}>{L.recentBatches.map((b) => <Row key={b.id} to={`/batches/${b.id}`} a={b.id} b={`${b.stage} · started ${fmtDate(b.initiationDate)}`} right={<Badge>{b.status}</Badge>} />)}</ListCard>
        <ListCard title="Pending QC Approvals" to="/qc/pending" empty={!L.pendingQc.length}>{L.pendingQc.map((q) => <Row key={q.id} to={`/qc/pending?view=${q.id}`} a={`${q.id} · ${q.batchId}`} b={`Lot ${num(q.lotQty)} · inspected ${fmtDate(q.inspectionDate)}`} right={<Badge>{q.approvalStatus}</Badge>} />)}</ListCard>
        <ListCard title="Upcoming Hardening Activities" to="/hardening/primary" empty={!L.hardeningDue.length}>{L.hardeningDue.map((r) => <Row key={r.id} to={`/hardening/${r.kind === 'Primary' ? 'primary' : 'secondary'}?view=${r.id}`} a={`${r.kind} · ${r.id} · ${r.batchId.slice(-3)}`} b={`${num(r.survivingQty)} surviving · ${r.survivalRate}% survival`} right={<span className="text-slate-600">Ready {fmtDate(r.expectedReadyDate, 'dd MMM')}</span>} />)}</ListCard>
        <ListCard title="Recent Customer Orders" to="/sales/orders" empty={!L.recentOrders.length}>{L.recentOrders.map((o) => <Row key={o.id} to={`/sales/orders?view=${o.id}`} a={`${o.id} · ${nm('customers', o.customerId)}`} b={`${num(o.qty)} plantlets · ${inr(o.total)}`} right={<Badge>{o.status}</Badge>} />)}</ListCard>
        <ListCard title="Pending Dispatches" to="/dispatch/pending" empty={!L.pendingDispatches.length}>{L.pendingDispatches.map((x) => <Row key={x.id} to={`/dispatch/pending?view=${x.id}`} a={`${x.id} · ${x.orderId}`} b={`${num(x.qty)} plantlets from ${x.batchId}`} right={<span className="text-slate-600">{fmtDate(x.dispatchDate, 'dd MMM')}</span>} />)}</ListCard>
        <ListCard title="Low Stock Alerts" to="/inventory/low-stock" empty={!L.lowStock.length}>{L.lowStock.map((m) => <Row key={m.id} to="/inventory/low-stock" a={m.name} b={`Min ${m.minStock} ${m.unit}`} right={<span className="text-red-600 font-semibold">{num(m.currentStock, 1)} {m.unit}</span>} />)}</ListCard>
        <ListCard title="Recent Farmer Complaints" to="/crm/complaints" empty={!L.complaints.length}>{L.complaints.map((t) => <Row key={t.id} to={`/crm/complaints?view=${t.id}`} a={`${t.id} · ${nm('customers', t.customerId)}`} b={String(t.description).slice(0, 60)} right={<Badge>{t.status}</Badge>} />)}</ListCard>
        <div className="card xl:col-span-2"><div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between"><h3 className="text-[13px] font-semibold text-navy-800">Recent Activity / Audit Timeline</h3><Link to="/activity" className="text-[11px] text-primary-600 font-medium">View all</Link></div>
          <ol className="px-4 py-3 space-y-2.5 relative">{L.activity.map((a) => <li key={a.id} className="flex gap-3 items-start"><span className="mt-1.5 w-2 h-2 rounded-full bg-primary-500 ring-4 ring-primary-50 shrink-0" /><div className="min-w-0"><p className="text-[12.5px] text-slate-800"><b>{a.action}</b> {a.recordId} <span className="text-slate-400">· {a.entity}</span></p><p className="text-[11px] text-slate-500">{a.user} · {fmtDateTime(a.ts)}</p></div></li>)}</ol></div>
      </div>
    </div>
  );
}
