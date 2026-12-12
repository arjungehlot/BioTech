import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, AlertTriangle, Banknote, Boxes, ClipboardCheck, FlaskConical, Layers, Leaf, PackageCheck, Sprout, TrendingUp, Truck, Users, ShoppingCart, ArrowRight, Inbox, MessageSquareWarning, Clock3, ListChecks } from 'lucide-react';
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
  return (<motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`card px-3 pt-2 pb-1.5 overflow-hidden ${className}`}><div className="mb-1 flex items-center gap-2 min-w-0"><span className="w-1 h-3.5 rounded-full bg-primary-500 shrink-0" /><h3 className="text-[12.5px] font-semibold text-navy-800 shrink-0">{title}</h3>{sub && <p className="text-[10.5px] text-slate-400 truncate">{sub}</p>}</div><div className="h-[168px]">{empty ? <div className="h-full flex items-center justify-center text-xs text-slate-400">No data for this period</div> : children}</div></motion.div>);
}
const LT = { green: 'bg-emerald-50 text-emerald-600', blue: 'bg-sky-50 text-sky-600', amber: 'bg-amber-50 text-amber-600', red: 'bg-red-50 text-red-500', violet: 'bg-violet-50 text-violet-600', slate: 'bg-slate-100 text-slate-500' };
function ListCard({ title, to, children, empty, icon: Icon = ListChecks, tone = 'green', count }) {
  return (<div className="card flex flex-col overflow-hidden"><div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-white"><h3 className="flex items-center gap-2 text-[12.5px] font-semibold text-navy-800 min-w-0"><span className={`w-6 h-6 rounded-lg grid place-items-center shrink-0 ${LT[tone]}`}><Icon size={13} /></span><span className="truncate">{title}</span>{count != null && <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 rounded-full px-1.5 py-px">{count}</span>}</h3>{to && <Link to={to} className="text-[11px] text-primary-600 font-medium inline-flex items-center gap-0.5 hover:underline shrink-0">View all<ArrowRight size={11} /></Link>}</div><ul className="divide-y divide-slate-50 flex-1">{empty ? <li className="px-3 py-5 flex flex-col items-center gap-1 text-xs text-slate-400"><Inbox size={18} className="text-slate-300" />Nothing to show</li> : children}</ul></div>);
}
const Row = ({ to, a, b, right }) => <li><Link to={to} className="flex items-center justify-between gap-2 px-3 py-[5px] hover:bg-primary-50/40"><span className="min-w-0"><span className="block text-[12px] font-medium text-slate-800 truncate">{a}</span><span className="block text-[10.5px] text-slate-500 truncate">{b}</span></span><span className="shrink-0 text-[11px]">{right}</span></Link></li>;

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
        <ChartCard title="Monthly Production Overview" sub="Healthy cultures, rooted plantlets and hardening starts" empty={!d.monthly.some((m) => m.Multiplied || m.Rooted || m.Hardened)}>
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
        <ChartCard title="Order Status Distribution" empty={!d.orderStatus.length}>
          <ResponsiveContainer><PieChart><Pie data={d.orderStatus} dataKey="value" nameKey="name" outerRadius={50} paddingAngle={1} cy="38%">{d.orderStatus.map((_, i) => <Cell key={i} fill={COL[i % COL.length]} />)}</Pie><Tooltip {...tip} /><Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10, lineHeight: "14px" }} /></PieChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Monthly Sales Performance" sub="Order value vs collections" className="xl:col-span-2" empty={!d.salesM.some((m) => m.Sales || m.Collections)}>
          <ResponsiveContainer><AreaChart data={d.salesM}><defs><linearGradient id="gS" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={COL[0]} stopOpacity={0.35} /><stop offset="95%" stopColor={COL[0]} stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" /><XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => '₹' + compact(v)} axisLine={false} tickLine={false} width={52} /><Tooltip {...tip} formatter={(v) => inr(v)} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /><Area type="monotone" dataKey="Sales" stroke={COL[0]} strokeWidth={2.5} fill="url(#gS)" /><Area type="monotone" dataKey="Collections" stroke={COL[2]} strokeWidth={2} fill="none" /></AreaChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Inventory Consumption" sub="Material value consumed in period (₹)" empty={!d.consumption.length} >
<ul className="h-full flex flex-col justify-between py-0.5">{(() => { const mx = Math.max(...d.consumption.map((c) => c.Value), 1); return d.consumption.slice(0, 9).map((c, i) => <li key={c.name} className="flex items-center gap-2 text-[11px]" title={`${c.name}: ${inr(c.Value)}`}><span className="w-[92px] truncate text-slate-600">{c.name}</span><span className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><span className="block h-full rounded-full" style={{ width: `${Math.max(3, (c.Value / mx) * 100)}%`, background: COL[i % 2 ? 2 : 0] }} /></span><span className="w-[52px] text-right font-semibold text-navy-800 tabular-nums">₹{compact(c.Value)}</span></li>); })()}</ul>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
        <ListCard icon={Layers} tone="green" title="Recent Production Batches" to="/batches" empty={!L.recentBatches.length}>{L.recentBatches.slice(0, 5).map((b) => <Row key={b.id} to={`/batches/${b.id}`} a={b.id} b={`${b.stage} · started ${fmtDate(b.initiationDate)}`} right={<Badge>{b.status}</Badge>} />)}</ListCard>
        <ListCard icon={ClipboardCheck} tone="amber" title="Pending QC Approvals" to="/qc/pending" empty={!L.pendingQc.length}>{L.pendingQc.slice(0, 5).map((q) => <Row key={q.id} to={`/qc/pending?view=${q.id}`} a={`${q.id} · ${q.batchId}`} b={`Lot ${num(q.lotQty)} · inspected ${fmtDate(q.inspectionDate)}`} right={<Badge>{q.approvalStatus}</Badge>} />)}</ListCard>
        <ListCard icon={Leaf} tone="green" title="Upcoming Hardening Activities" to="/hardening/primary" empty={!L.hardeningDue.length}>{L.hardeningDue.slice(0, 5).map((r) => <Row key={r.id} to={`/hardening/${r.kind === 'Primary' ? 'primary' : 'secondary'}?view=${r.id}`} a={`${r.kind} · ${r.id} · ${r.batchId.slice(-3)}`} b={`${num(r.survivingQty)} surviving · ${r.survivalRate}% survival`} right={<span className="text-slate-600">Ready {fmtDate(r.expectedReadyDate, 'dd MMM')}</span>} />)}</ListCard>
        <ListCard icon={ShoppingCart} tone="blue" title="Recent Customer Orders" to="/sales/orders" empty={!L.recentOrders.length}>{L.recentOrders.slice(0, 5).map((o) => <Row key={o.id} to={`/sales/orders?view=${o.id}`} a={`${o.id} · ${nm('customers', o.customerId)}`} b={`${num(o.qty)} plantlets · ${inr(o.total)}`} right={<Badge>{o.status}</Badge>} />)}</ListCard>
        <ListCard icon={Truck} tone="violet" title="Pending Dispatches" to="/dispatch/pending" empty={!L.pendingDispatches.length}>{L.pendingDispatches.slice(0, 5).map((x) => <Row key={x.id} to={`/dispatch/pending?view=${x.id}`} a={`${x.id} · ${x.orderId}`} b={`${num(x.qty)} plantlets from ${x.batchId}`} right={<span className="text-slate-600">{fmtDate(x.dispatchDate, 'dd MMM')}</span>} />)}</ListCard>
        <ListCard icon={AlertTriangle} tone="red" title="Low Stock Alerts" to="/inventory/low-stock" empty={!L.lowStock.length}>{L.lowStock.slice(0, 5).map((m) => <Row key={m.id} to="/inventory/low-stock" a={m.name} b={`Min ${m.minStock} ${m.unit}`} right={<span className="text-red-600 font-semibold">{num(m.currentStock, 1)} {m.unit}</span>} />)}</ListCard>
        <ListCard icon={MessageSquareWarning} tone="red" title="Recent Farmer Complaints" to="/crm/complaints" empty={!L.complaints.length}>{L.complaints.slice(0, 5).map((t) => <Row key={t.id} to={`/crm/complaints?view=${t.id}`} a={`${t.id} · ${nm('customers', t.customerId)}`} b={String(t.description).slice(0, 60)} right={<Badge>{t.status}</Badge>} />)}</ListCard>
        <div className="card xl:col-span-2 overflow-hidden"><div className="px-3 py-1.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-white flex items-center justify-between"><h3 className="flex items-center gap-2 text-[12.5px] font-semibold text-navy-800"><span className="w-6 h-6 rounded-lg grid place-items-center bg-slate-100 text-slate-500"><Clock3 size={13} /></span>Recent Activity / Audit Timeline</h3><Link to="/activity" className="text-[11px] text-primary-600 font-medium">View all</Link></div>
          <ol className="px-4 py-2.5 grid sm:grid-cols-2 gap-x-6 gap-y-2">{L.activity.slice(0, 8).map((a) => <li key={a.id} className="flex gap-3 items-start"><span className="mt-1.5 w-2 h-2 rounded-full bg-primary-500 ring-4 ring-primary-50 shrink-0" /><div className="min-w-0"><p className="text-[12.5px] text-slate-800"><b>{a.action}</b> {a.recordId} <span className="text-slate-400">· {a.entity}</span></p><p className="text-[11px] text-slate-500">{a.user} · {fmtDateTime(a.ts)}</p></div></li>)}</ol></div>
      </div>
    </div>
  );
}
