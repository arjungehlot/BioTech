import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, CircleDot, Sprout, Scissors, FlaskConical, Layers, Leaf, ShieldCheck, Boxes, ClipboardList, Truck, Dna, ChevronRight, Plus } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import Badge from '../components/ui/Badge';
import Drawer from '../components/ui/Drawer';
import { batchService } from '../services/batchService';
import { dataService as ds } from '../services/dataService';
import { ENTITIES } from '../config/entities';
import { buildColumns } from '../lib/crud';
import { useDb } from '../context/hooks';
import { fmtDate, inr, num, pct } from '../lib/format';

const fmt = (c, r) => { const v = c.accessor ? c.accessor(r) : r[c.key]; if (c.type === 'status') return v ? <Badge>{v}</Badge> : '–'; if (c.type === 'money') return inr(v); if (c.type === 'number') return num(v, c.decimals || 0); if (c.type === 'percent') return pct(v); if (c.type === 'date') return fmtDate(v); return v == null || v === '' ? '–' : String(v); };

export default function BatchDetail() {
  const { id } = useParams(); const nav = useNavigate(); const version = useDb(); const [stageOpen, setStageOpen] = useState(null);
  const b = ds.get('productionBatches', id);
  const s = useMemo(() => (b ? batchService.summary(id) : null), [id, version]); // eslint-disable-line
  const recon = useMemo(() => (b ? batchService.reconciliation(id) : []), [id, version]); // eslint-disable-line
  if (!b) return <div className="card p-8 text-center"><p className="text-sm text-slate-600">Batch “{id}” was not found.</p><Link to="/batches" className="btn-primary mt-3 inline-flex">Back to Batch Register</Link></div>;
  const mp = ds.get('motherPlants', b.motherPlantId); const ex = ds.get('explantCollections', b.explantId);
  const stages = [
    { key: 'mother', label: 'Mother Plant', icon: Sprout, entity: 'motherPlants', rows: mp ? [mp] : [], qty: null, link: '/mother/register' },
    { key: 'explant', label: 'Explant Collection', icon: Scissors, entity: 'explantCollections', rows: ex ? [ex] : [], qty: ex && ex.quantity, link: '/lab/explants' },
    { key: 'init', label: 'Initiation', icon: FlaskConical, entity: 'cultureInitiation', rows: s.inits, qty: s.initCulture, link: '/lab/initiation' },
    { key: 'mult', label: 'Multiplication', icon: Layers, entity: 'multiplicationCycles', rows: s.mults, qty: s.lastHealthy, link: '/lab/multiplication', sub: `${s.mults.length} cycle(s)` },
    { key: 'root', label: 'Rooting', icon: Dna, entity: 'rootingRecords', rows: s.roots, qty: s.roots.reduce((a, r) => a + r.readyQty, 0), link: '/lab/rooting' },
    { key: 'prim', label: 'Primary Hardening', icon: Leaf, entity: 'primaryHardening', rows: s.prims, qty: s.prims.reduce((a, r) => a + r.survivingQty, 0), link: '/hardening/primary' },
    { key: 'sec', label: 'Secondary Hardening', icon: Leaf, entity: 'secondaryHardening', rows: s.secs, qty: s.secs.reduce((a, r) => a + r.survivingQty, 0), link: '/hardening/secondary' },
    { key: 'qc', label: 'QC', icon: ShieldCheck, entity: 'qcInspections', rows: s.qcs, qty: s.approvedTotal, link: '/qc/inspections', sub: s.qcPending ? `${num(s.qcPending)} pending` : '' },
    { key: 'stock', label: 'Saleable Stock', icon: Boxes, entity: 'stockMovements', rows: ds.list('stockMovements').filter((m) => m.itemType === 'Plantlet' && m.itemId === id), qty: s.saleable, link: '/inventory/batch-stock', sub: `${num(s.reserved)} reserved` },
    { key: 'alloc', label: 'Order Allocation', icon: ClipboardList, entity: 'batchAllocations', rows: s.allocs, qty: s.allocs.reduce((a, r) => a + r.qty, 0), link: '/dispatch/allocations' },
    { key: 'disp', label: 'Dispatch', icon: Truck, entity: 'dispatches', rows: ds.list('dispatches').filter((d) => d.batchId === id && d.status !== 'Cancelled'), qty: s.dispatched, link: '/dispatch/dispatches' },
  ];
  const stageIdx = { Registered: 0, Initiation: 2, Multiplication: 3, Rooting: 4, 'Primary Hardening': 5, 'Secondary Hardening': 6, QC: 7, Saleable: 8, Completed: 10 }[b.stage] ?? 0;
  const current = Math.max(stageIdx, ...stages.map((st, i) => (st.rows.length ? i : 0)));
  const events = [];
  const ev = (date, label, detail) => date && events.push({ date, label, detail });
  ev(ex && ex.collectionDate, 'Explants collected', `${num(ex && ex.quantity)} from ${b.motherPlantId}`);
  s.inits.forEach((i) => ev(i.initiationDate, 'Culture initiation', `${num(i.explantQty)} explants → ${num(i.cultureQty)} cultures`));
  s.mults.forEach((m) => ev(m.subcultureDate, `Multiplication cycle ${m.cycleNo}`, `${num(m.previousQty)} → ${num(m.newQty)} (×${m.ratio}), ${num(m.contaminationQty)} contaminated`));
  s.roots.forEach((r) => { ev(r.transferDate, 'Transferred to rooting', `${num(r.cultureQty)} cultures`); ev(r.completionDate, 'Rooting completed', `${num(r.rootedQty)} rooted (${r.successRate}%)`); });
  s.prims.forEach((p) => ev(p.transferDate, `Primary hardening – ${p.trayNo}`, `${num(p.initialQty)} in, ${num(p.survivingQty)} surviving`));
  s.secs.forEach((p) => ev(p.transferDate, `Secondary hardening – ${p.bedNo}`, `${num(p.initialQty)} in, ${num(p.survivingQty)} surviving`));
  s.qcs.forEach((q) => { ev(q.inspectionDate, `QC inspection ${q.id}`, `Lot ${num(q.lotQty)}`); if (q.released) ev(q.approvedDate, `QC ${q.approvalStatus} – released`, `${num(q.acceptedQty)} accepted / ${num(q.rejectedQty)} rejected`); });
  s.allocs.forEach((a) => ev(a.date, `Allocated to ${a.orderId}`, `${num(a.qty)} plantlets`));
  s.disp.forEach((d) => ev(d.dispatchDate, `Dispatched – ${d.id}`, `${num(d.qty)} to ${((ds.get('customers', (ds.get('salesOrders', d.orderId) || {}).customerId)) || {}).name || ''}`));
  events.sort((a, b2) => a.date.localeCompare(b2.date));
  const customers = ds.list('dispatches').filter((d) => d.batchId === id && d.status !== 'Cancelled').map((d) => { const o = ds.get('salesOrders', d.orderId) || {}; const c = ds.get('customers', o.customerId) || {}; return { id: d.id, order: d.orderId, customer: c.name, place: [c.village, c.district].filter(Boolean).join(', '), mobile: c.mobile, qty: d.qty, date: d.dispatchDate, status: d.status }; });
  const next = { Registered: ['/lab/initiation', 'Record culture initiation'], Initiation: ['/lab/multiplication', 'Record multiplication cycle'], Multiplication: ['/lab/rooting', 'Move cultures to rooting'], Rooting: ['/hardening/primary', 'Start primary hardening'], 'Primary Hardening': ['/hardening/secondary', 'Transfer to secondary hardening'], 'Secondary Hardening': ['/qc/inspections', 'Create QC inspection'] }[b.stage];
  const open = stages.find((x) => x.key === stageOpen); const cfg = open && ENTITIES[open.entity];
  const kpis = [['Total in pipeline', num(s.totalQty)], ['Saleable', num(s.saleable)], ['Reserved', num(s.reserved)], ['Dispatched', num(s.dispatched)], ['Rejected / lost', num(s.rejected)], ['Contamination', num(s.contamination)]];
  return (
    <div className="space-y-3">
      <PageHeader title={b.id} description={`${b.variety} · started ${fmtDate(b.initiationDate)} · responsible: ${(ds.get('employees', b.responsibleId) || {}).name || '–'}`} icon={Layers}>
        <Badge>{b.status}</Badge><Badge tone="blue">{b.stage}</Badge>
        {next && <Link to={`${next[0]}?new=1`} className="btn-primary"><Plus size={13} />{next[1]}</Link>}
        <button className="btn-outline" onClick={() => nav('/batches')}><ArrowLeft size={13} />Batch Register</button>
      </PageHeader>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5">{kpis.map(([l, v], i) => <motion.div key={l} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="card p-3"><p className="text-[11px] text-slate-500">{l}</p><p className="text-xl font-bold text-navy-800">{v}</p></motion.div>)}</div>

      <div className="card p-4">
        <h3 className="text-[13px] font-semibold text-navy-800 mb-3">Manufacturing Journey <span className="font-normal text-slate-400">· click a stage for its records</span></h3>
        <div className="overflow-x-auto pb-1"><ol className="flex items-start min-w-[1000px]">
          {stages.map((st, i) => { const done = st.rows.length > 0 && i < current; const active = i === current; const Icon = st.icon; return (
            <li key={st.key} className="flex-1 flex items-start">
              <button onClick={() => setStageOpen(st.key)} className="flex flex-col items-center text-center w-full group">
                <span className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition ${active ? 'bg-primary-600 border-primary-600 text-white shadow-md ring-4 ring-primary-100' : st.rows.length ? 'bg-primary-50 border-primary-400 text-primary-700' : 'bg-white border-slate-200 text-slate-300'} group-hover:scale-105`}>{done ? <Check size={17} /> : <Icon size={16} />}</span>
                <span className={`mt-1.5 text-[11px] font-medium leading-tight ${st.rows.length ? 'text-slate-800' : 'text-slate-400'}`}>{st.label}</span>
                <span className="text-[10.5px] text-slate-500">{st.qty != null && st.rows.length ? num(st.qty) : st.rows.length ? `${st.rows.length} rec.` : '—'}</span>
                {st.sub && <span className="text-[10px] text-slate-400">{st.sub}</span>}
              </button>
              {i < stages.length - 1 && <ChevronRight size={14} className="text-slate-300 mt-3 shrink-0 -mx-1" />}
            </li>); })}
        </ol></div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-2.5">
        <div className="card xl:col-span-2 overflow-hidden"><div className="px-3 py-2 border-b border-slate-100"><h3 className="text-[13px] font-semibold text-navy-800">Quantity Reconciliation</h3><p className="text-[11px] text-slate-500">Input + gain − rejected − transferred out − remaining = 0 at every stage</p></div>
          <div className="overflow-x-auto"><table className="w-full"><thead><tr>{['Stage', 'Input', 'Gain', 'Rejected / Lost', 'Transferred Out', 'Remaining', 'Variance'].map((h, i) => <th key={h} className={`th ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
            <tbody>{recon.map((r) => <tr key={r.stage}><td className="td font-medium">{r.stage}</td>{['input', 'gain', 'rejected', 'output', 'remaining'].map((k) => <td key={k} className="td text-right tabular-nums">{r[k] ? num(r[k]) : '–'}</td>)}<td className={`td text-right tabular-nums font-semibold ${r.check === 0 ? 'text-emerald-600' : 'text-red-600'}`}>{r.check === 0 ? '✓ 0' : num(r.check)}</td></tr>)}{!recon.length && <tr><td className="td text-slate-400" colSpan={7}>No stage data yet.</td></tr>}</tbody></table></div></div>
        <div className="card p-3"><h3 className="text-[13px] font-semibold text-navy-800 mb-2">Source Traceability</h3>
          <dl className="space-y-1.5 text-[12.5px]">{[['Mother plant', mp && `${mp.id} · ${mp.sourceOrg}`], ['Selection', mp && mp.selectionStatus], ['Health', mp && mp.healthStatus], ['Explant collection', ex && `${ex.id} · ${fmtDate(ex.collectionDate)}`], ['Explant type', ex && ex.explantType], ['Lab reference', ex && ex.labRef]].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-800">{v || '–'}</dd></div>)}</dl></div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
        <div className="card p-3"><h3 className="text-[13px] font-semibold text-navy-800 mb-3">Batch Timeline</h3>
          {events.length === 0 ? <p className="text-xs text-slate-400">No activity recorded yet.</p> : <ol className="relative border-l-2 border-primary-100 ml-2 space-y-3 max-h-[420px] overflow-y-auto pr-2">{events.map((e, i) => <li key={i} className="ml-4 relative"><span className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-white border-2 border-primary-500" /><p className="text-[12.5px] font-medium text-slate-800">{e.label}</p><p className="text-[11.5px] text-slate-500">{e.detail}</p><p className="text-[10.5px] text-slate-400 flex items-center gap-1"><CircleDot size={9} />{fmtDate(e.date)}</p></li>)}</ol>}</div>
        <div className="card overflow-hidden"><div className="px-3 py-2 border-b border-slate-100"><h3 className="text-[13px] font-semibold text-navy-800">Customer Traceability · who received this batch</h3></div>
          <div className="overflow-x-auto"><table className="w-full"><thead><tr>{['Dispatch', 'Order', 'Customer', 'Village / District', 'Mobile', 'Qty', 'Date', 'Status'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>
            {customers.map((c) => <tr key={c.id}><td className="td font-mono text-[12px]">{c.id}</td><td className="td font-mono text-[12px]">{c.order}</td><td className="td">{c.customer}</td><td className="td">{c.place}</td><td className="td">{c.mobile}</td><td className="td text-right tabular-nums">{num(c.qty)}</td><td className="td">{fmtDate(c.date)}</td><td className="td"><Badge>{c.status}</Badge></td></tr>)}
            {!customers.length && <tr><td className="td text-slate-400" colSpan={8}>No dispatches from this batch yet.</td></tr>}</tbody></table></div></div>
      </div>

      <Drawer open={!!open} onClose={() => setStageOpen(null)} title={open ? `${open.label} records` : ''} description={`Batch ${b.id}`} width="sm:w-[560px]" footer={open && <div className="flex justify-end"><Link to={open.link} className="btn-outline">Open module</Link></div>}>
        {open && (open.rows.length === 0 ? <p className="text-sm text-slate-500">No records for this stage yet.</p> : <div className="space-y-3">{open.rows.map((r) => (
          <div key={r.id} className="border border-slate-200 rounded-xl p-3"><p className="text-[11px] font-mono text-primary-700 mb-1.5">{r.id}</p>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">{buildColumns(cfg).filter((c) => c.key !== 'id').slice(0, 12).map((c) => <div key={c.key}><dt className="text-[10.5px] text-slate-500">{c.label}</dt><dd className="text-[12.5px] text-slate-800 break-words">{fmt(c, cfg.derive ? { ...r, ...cfg.derive(r) } : r)}</dd></div>)}</dl></div>))}</div>)}
      </Drawer>
    </div>
  );
}
