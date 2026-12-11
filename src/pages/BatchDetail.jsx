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

const evKind = (l) => {
  if (/^Explants/i.test(l)) return { icon: Scissors, cls: 'bg-lime-100 text-lime-700' };
  if (/initiation/i.test(l) && !/hardening/i.test(l)) return { icon: FlaskConical, cls: 'bg-sky-100 text-sky-700' };
  if (/multiplication/i.test(l)) return { icon: Layers, cls: 'bg-indigo-100 text-indigo-700' };
  if (/rooting/i.test(l)) return { icon: Dna, cls: 'bg-teal-100 text-teal-700' };
  if (/hardening/i.test(l)) return { icon: Leaf, cls: 'bg-emerald-100 text-emerald-700' };
  if (/^QC/i.test(l)) return { icon: ShieldCheck, cls: 'bg-violet-100 text-violet-700' };
  if (/^Allocated/i.test(l)) return { icon: ClipboardList, cls: 'bg-amber-100 text-amber-700' };
  if (/^Dispatched/i.test(l)) return { icon: Truck, cls: 'bg-blue-100 text-blue-700' };
  return { icon: CircleDot, cls: 'bg-slate-100 text-slate-600' };
};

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
  const seg = [['Dispatched', s.dispatched, 'bg-sky-500'], ['Reserved', s.reserved, 'bg-violet-500'], ['Saleable', s.saleable, 'bg-emerald-500'], ['Rejected / lost', s.rejected, 'bg-red-400'], ['Contamination', s.contamination, 'bg-amber-400']];
  const segTotal = seg.reduce((a, x) => a + (x[1] || 0), 0) || 1;
  const kpis = [['Total in pipeline', s.totalQty, 'text-navy-800'], ['Saleable', s.saleable, 'text-emerald-600'], ['Reserved', s.reserved, 'text-violet-600'], ['Dispatched', s.dispatched, 'text-sky-600'], ['Rejected / lost', s.rejected, 'text-red-500'], ['Contamination', s.contamination, 'text-amber-600']];
  const resp = (ds.get('employees', b.responsibleId) || {}).name || '–';
  const th = 'px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 bg-slate-50 whitespace-nowrap';
  const tdc = 'px-2.5 py-1.5 text-[12px] whitespace-nowrap';
  return (
    <div className="space-y-2.5">
      {/* Hero */}
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="card overflow-hidden">
        <div className="relative px-4 py-3 bg-gradient-to-r from-primary-700 via-primary-600 to-emerald-500 text-white">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_85%_20%,white,transparent_45%)]" />
          <div className="relative flex flex-wrap items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur grid place-items-center shrink-0"><Layers size={20} /></span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap"><h1 className="text-[18px] font-bold tracking-tight leading-tight">{b.id}</h1><span className="text-[10.5px] font-semibold uppercase rounded-full bg-white/20 px-2 py-0.5">{b.status}</span><span className="text-[10.5px] font-semibold uppercase rounded-full bg-white text-primary-700 px-2 py-0.5">{b.stage}</span></div>
              <p className="text-[12px] text-white/85 truncate">{b.variety} · started {fmtDate(b.initiationDate)} · responsible: {resp}</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {next && <Link to={`${next[0]}?new=1`} className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-white text-primary-700 text-[12px] font-semibold hover:bg-primary-50"><Plus size={13} />{next[1]}</Link>}
              <button className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-[12px] font-medium" onClick={() => nav('/batches')}><ArrowLeft size={13} />Batch Register</button>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 divide-x divide-slate-100">
          {kpis.map(([l, v, c]) => <div key={l} className="px-3 py-2"><p className="text-[10.5px] text-slate-500">{l}</p><p className={`text-[18px] leading-6 font-bold tabular-nums ${c}`}>{num(v)}</p></div>)}
        </div>
        <div className="px-3 pb-2.5">
          <div className="flex h-2 rounded-full overflow-hidden bg-slate-100">{seg.map(([l, v, c]) => v > 0 && <div key={l} className={c} style={{ width: `${(v / segTotal) * 100}%` }} title={`${l}: ${num(v)}`} />)}</div>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">{seg.map(([l, v, c]) => <span key={l} className="inline-flex items-center gap-1 text-[10.5px] text-slate-500"><span className={`w-1.5 h-1.5 rounded-full ${c}`} />{l} {Math.round((v / segTotal) * 100)}%</span>)}</div>
        </div>
      </motion.div>

      {/* Journey */}
      <div className="card px-3 py-2.5">
        <div className="flex items-center justify-between mb-2"><h3 className="text-[12.5px] font-semibold text-navy-800">Manufacturing Journey</h3><span className="text-[10.5px] text-slate-400">Click a stage to see its records</span></div>
        <ol className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11 gap-1.5">
          {stages.map((st, i) => { const has = st.rows.length > 0; const done = has && i < current; const active = i === current; const Icon = st.icon; return (
            <li key={st.key}>
              <button onClick={() => setStageOpen(st.key)} className={`w-full h-full text-left rounded-lg border px-2 py-1.5 transition group hover:shadow-md ${active ? 'bg-primary-600 border-primary-600 text-white shadow-md' : has ? 'bg-primary-50/60 border-primary-200 hover:border-primary-400' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                <div className="flex items-center justify-between"><span className={`w-6 h-6 rounded-md grid place-items-center ${active ? 'bg-white/20' : has ? 'bg-primary-100 text-primary-700' : 'bg-white text-slate-300'}`}>{done ? <Check size={13} /> : <Icon size={13} />}</span><span className={`text-[9.5px] font-medium ${active ? 'text-white/70' : 'text-slate-400'}`}>{i + 1}</span></div>
                <p className={`mt-1 text-[10.5px] font-medium leading-tight line-clamp-2 min-h-[26px] ${active ? 'text-white' : has ? 'text-slate-800' : 'text-slate-400'}`}>{st.label}</p>
                <p className={`text-[12px] font-bold tabular-nums ${active ? 'text-white' : has ? 'text-primary-700' : 'text-slate-300'}`}>{st.qty != null && has ? num(st.qty) : has ? `${st.rows.length} rec.` : '—'}</p>
                <p className={`text-[9.5px] truncate min-h-[12px] ${active ? 'text-white/75' : 'text-slate-400'}`}>{st.sub || '\u00a0'}</p>
              </button>
            </li>); })}
        </ol>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-2.5 items-start">
        <div className="xl:col-span-8 space-y-2.5">
          <div className="card overflow-hidden">
            <div className="px-3 py-2 border-b border-slate-100 flex items-baseline gap-2"><h3 className="text-[12.5px] font-semibold text-navy-800">Quantity Reconciliation</h3><p className="text-[10.5px] text-slate-400 truncate">Input + gain − rejected − transferred out − remaining = 0</p></div>
            <div className="overflow-x-auto"><table className="w-full"><thead><tr>{['Stage', 'Input', 'Gain', 'Rejected / Lost', 'Transferred Out', 'Remaining', 'Variance'].map((h, i) => <th key={h} className={`${th} ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
              <tbody>{recon.map((r) => <tr key={r.stage} className="border-t border-slate-100 hover:bg-slate-50/70"><td className={`${tdc} font-medium text-slate-800`}>{r.stage}</td>{['input', 'gain', 'rejected', 'output', 'remaining'].map((k) => <td key={k} className={`${tdc} text-right tabular-nums text-slate-600`}>{r[k] ? num(r[k]) : '–'}</td>)}<td className={`${tdc} text-right`}><span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${r.check === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>{r.check === 0 ? '✓ 0' : num(r.check)}</span></td></tr>)}{!recon.length && <tr><td className={`${tdc} text-slate-400`} colSpan={7}>No stage data yet.</td></tr>}</tbody></table></div>
          </div>
          <div className="card overflow-hidden">
            <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between"><h3 className="text-[12.5px] font-semibold text-navy-800">Customer Traceability <span className="font-normal text-slate-400">· who received this batch</span></h3><span className="text-[10.5px] text-slate-400">{customers.length} dispatch(es)</span></div>
            <div className="overflow-x-auto"><table className="w-full"><thead><tr>{['Dispatch', 'Order', 'Customer', 'Village / District', 'Mobile', 'Qty', 'Date', 'Status'].map((h, i) => <th key={h} className={`${th} ${h === 'Qty' ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead><tbody>
              {customers.map((c) => <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50/70"><td className={`${tdc} font-mono text-[11.5px]`}>{c.id}</td><td className={`${tdc} font-mono text-[11.5px]`}>{c.order}</td><td className={`${tdc} font-medium`}>{c.customer}</td><td className={tdc}>{c.place}</td><td className={tdc}>{c.mobile}</td><td className={`${tdc} text-right tabular-nums`}>{num(c.qty)}</td><td className={tdc}>{fmtDate(c.date)}</td><td className={tdc}><Badge>{c.status}</Badge></td></tr>)}
              {!customers.length && <tr><td className={`${tdc} text-slate-400`} colSpan={8}>No dispatches from this batch yet.</td></tr>}</tbody></table></div>
          </div>
        </div>
        <div className="xl:col-span-4 space-y-2.5">
          <div className="card p-3">
            <h3 className="text-[12.5px] font-semibold text-navy-800 mb-2 flex items-center gap-1.5"><Sprout size={14} className="text-primary-600" />Source Traceability</h3>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2">{[['Mother plant', mp && `${mp.id} · ${mp.sourceOrg}`, 1], ['Selection', mp && mp.selectionStatus], ['Health', mp && mp.healthStatus], ['Explant collection', ex && `${ex.id} · ${fmtDate(ex.collectionDate)}`], ['Explant type', ex && ex.explantType], ['Lab reference', ex && ex.labRef]].map(([k, v, full]) => <div key={k} className={`rounded-lg bg-slate-50 px-2 py-1.5 ${full ? 'col-span-2' : ''}`}><dt className="text-[10px] text-slate-400 leading-tight">{k}</dt><dd className="text-[12px] font-medium text-slate-800 break-words">{v || '–'}</dd></div>)}</dl>
          </div>
          <div className="card p-3">
            <h3 className="text-[12.5px] font-semibold text-navy-800 mb-2 flex items-center gap-1.5"><CircleDot size={13} className="text-primary-600" />Batch Timeline <span className="font-normal text-slate-400">({events.length})</span></h3>
            {events.length === 0 ? <p className="text-xs text-slate-400">No activity recorded yet.</p> : <ol className="relative max-h-[360px] overflow-y-auto pr-1 -mr-1">
              <span className="absolute left-[13px] top-2 bottom-2 w-px bg-gradient-to-b from-primary-300 via-slate-200 to-slate-100" />
              {events.map((e, i) => { const k = evKind(e.label); const Icon = k.icon; return (
                <li key={i} className="relative flex gap-2.5 pb-2 last:pb-0">
                  <span className={`relative z-10 w-[27px] h-[27px] shrink-0 rounded-full grid place-items-center ring-4 ring-white ${k.cls}`}><Icon size={13} /></span>
                  <div className="min-w-0 flex-1 rounded-lg bg-slate-50/80 hover:bg-primary-50/50 transition px-2.5 py-1.5">
                    <div className="flex items-baseline justify-between gap-2"><p className="text-[12px] font-semibold text-slate-800 truncate">{e.label}</p><span className="text-[10px] font-medium text-slate-400 shrink-0">{fmtDate(e.date)}</span></div>
                    <p className="text-[11px] text-slate-500 leading-snug">{e.detail}</p>
                  </div>
                </li>); })}
            </ol>}
          </div>
        </div>
      </div>

      <Drawer open={!!open} onClose={() => setStageOpen(null)} title={open ? `${open.label} records` : ''} description={`Batch ${b.id}`} width="sm:w-[560px]" footer={open && <div className="flex items-center justify-between"><span className="text-[11px] text-slate-500">{open.rows.length} record(s)</span><Link to={open.link} className="btn-primary">Open module</Link></div>}>
        {open && (open.rows.length === 0 ? <p className="text-sm text-slate-500">No records for this stage yet.</p> : <div className="space-y-2">{open.rows.map((r) => { const rr = cfg.derive ? { ...r, ...cfg.derive(r) } : r; const cols = buildColumns(cfg).filter((c) => c.key !== 'id' && c.key !== 'batchId'); const st = cols.find((c) => c.type === 'status'); const rest = cols.filter((c) => c !== st).slice(0, 14); return (
          <div key={r.id} className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <div className="flex items-center justify-between px-3 py-1.5 bg-gradient-to-r from-primary-50 to-white border-b border-slate-100"><span className="text-[11.5px] font-mono font-semibold text-primary-700">{r.id}</span>{st && fmt(st, rr)}</div>
            <dl className="grid grid-cols-3 gap-x-3 gap-y-2 p-3">{rest.map((c) => <div key={c.key} className="min-w-0"><dt className="text-[10px] text-slate-400 leading-tight">{c.label}</dt><dd className="text-[12px] font-medium text-slate-800 break-words leading-snug">{fmt(c, rr)}</dd></div>)}</dl>
          </div>); })}</div>)}
      </Drawer>
    </div>
  );
}
