import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, Search, Plus, FlaskConical, Sprout, AlertTriangle, IndianRupee, Layers, ArrowUpDown, X, ExternalLink, Package } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import Drawer from '../components/ui/Drawer';
import Badge from '../components/ui/Badge';
import { dataService as ds } from '../services/dataService';
import { batchService } from '../services/batchService';
import { useDb } from '../context/hooks';
import { fmtDate, inr, num, round2 } from '../lib/format';

const STAGES = [['lab', 'In Lab (WIP)', 'bg-sky-400'], ['primary', 'Primary Hardening', 'bg-teal-400'], ['secondary', 'Secondary Hardening', 'bg-emerald-400'], ['qc', 'QC Pending', 'bg-amber-400'], ['saleable', 'Saleable', 'bg-green-600'], ['reserved', 'Reserved', 'bg-violet-400'], ['dispatched', 'Dispatched', 'bg-slate-400']];
const loc = (id) => (ds.get('locations', id) || {}).name || '';
const th = 'px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 bg-slate-50 whitespace-nowrap select-none';
const td = 'px-2.5 py-1.5 text-[12px] whitespace-nowrap';

function pipeline() {
  const t = { onHand: 0, lab: 0, rooted: 0, primary: 0, secondary: 0, qc: 0, saleable: 0, reserved: 0, dispatched: 0 };
  ds.list('productionBatches').forEach((b) => { const s = batchService.summary(b.id); t.lab += s.cultureAvailable + s.rootedAwaiting; t.rooted += s.rootedAwaiting; t.primary += s.primaryActive; t.secondary += s.secondaryActive; t.qc += s.qcPending; t.onHand += s.onHandApproved; t.saleable += s.saleable; t.reserved += s.reserved; t.dispatched += s.dispatched; });
  return t;
}
function buildItems(p) {
  const raw = ds.list('rawMaterials').map((m) => ({ key: m.id, code: m.id, name: m.name, type: 'Raw Material', category: m.category, unit: m.unit, stock: m.currentStock, reserved: 0, avail: m.currentStock, min: m.minStock, rate: m.price, value: round2(m.currentStock * m.price), status: m.status === 'Inactive' ? 'Inactive' : m.currentStock <= 0 ? 'Out of Stock' : m.currentStock < m.minStock ? 'Low Stock' : 'OK', where: loc(m.locationId), extra: (ds.get('suppliers', m.supplierId) || {}).name || '', link: `/master/materials?view=${m.id}`, ref: m }));
  const prod = ds.list('products').map((x) => {
    const map = { 'Tissue Culture Plantlet': [p.onHand, 'Saleable', p.reserved, p.saleable], 'Primary Hardened': [p.primary, 'Primary hardening', 0, p.primary], 'Rooted Plantlet': [p.rooted, 'Lab – rooted', 0, p.rooted] }[x.category] || [0, '–', 0, 0];
    return { key: x.id, code: x.id, name: x.name, type: 'Plantlet', category: x.category, unit: x.unit, stock: map[0], reserved: map[2], avail: map[3], min: null, rate: x.price, value: round2(map[0] * x.price), status: x.status === 'Inactive' ? 'Inactive' : map[3] > 0 ? 'OK' : map[0] > 0 ? 'All Reserved' : 'Out of Stock', where: map[1], extra: x.variety, link: `/master/products?view=${x.id}`, ref: x };
  });
  return [...raw, ...prod];
}
const Tile = ({ icon: Icon, label, value, tone = 'slate', sub }) => { const T = { slate: 'bg-slate-50 border-slate-200 text-slate-500', green: 'bg-emerald-50/70 border-emerald-100 text-emerald-600', blue: 'bg-sky-50/70 border-sky-100 text-sky-600', amber: 'bg-amber-50/70 border-amber-100 text-amber-600', red: 'bg-red-50/70 border-red-100 text-red-500' }; return <div className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${T[tone]}`}><span className="w-8 h-8 rounded-lg bg-white/80 grid place-items-center shrink-0 shadow-sm"><Icon size={16} /></span><div className="min-w-0"><p className="text-[10.5px] font-medium text-slate-500 leading-tight">{label}</p><p className="text-[18px] font-extrabold tabular-nums text-navy-800 leading-tight truncate">{value}</p>{sub && <p className="text-[10px] text-slate-400 leading-tight">{sub}</p>}</div></div>; };

function Detail({ item, onClose }) {
  const isMat = item.type === 'Raw Material';
  const lots = isMat ? ds.list('inventory').filter((l) => l.materialId === item.code && l.qty > 0) : [];
  const moves = isMat ? ds.list('stockMovements').filter((m) => m.itemType === 'Material' && m.itemId === item.code).sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id)).slice(0, 8) : [];
  const batches = !isMat ? ds.list('productionBatches').map((b) => { const s = batchService.summary(b.id); return { id: b.id, stage: b.stage, lab: s.cultureAvailable + s.rootedAwaiting, hard: s.primaryActive + s.secondaryActive, qc: s.qcPending, saleable: s.saleable, reserved: s.reserved, disp: s.dispatched }; }).filter((b) => b.lab + b.hard + b.qc + b.saleable + b.reserved + b.disp > 0) : [];
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-1.5">
        <Tile icon={Package} label="On hand" value={`${num(item.stock, 2)} ${item.unit}`} tone="green" />
        {isMat ? <Tile icon={AlertTriangle} label="Minimum stock" value={`${num(item.min)} ${item.unit}`} tone={item.status === 'Low Stock' ? 'red' : 'blue'} /> : <Tile icon={Layers} label="Reserved (allocated)" value={num(item.reserved)} tone="amber" />}
        {isMat ? <Tile icon={IndianRupee} label="Stock value" value={inr(item.value)} tone="slate" /> : <Tile icon={Sprout} label="Available to sell" value={num(item.avail)} tone="blue" />}
      </div>
      {!isMat && item.category === 'Tissue Culture Plantlet' && <p className="text-[11px] text-slate-500 bg-sky-50/60 border border-sky-100 rounded-lg px-2.5 py-1.5"><b>How stock moves:</b> Allocation moves plantlets from <i>Available</i> to <i>Reserved</i> (On hand stays). <b>Confirm dispatch</b> then deducts them from <i>On hand</i> and <i>Reserved</i>.</p>}
      <div className="rounded-xl border border-slate-200 bg-white p-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px]">
        {[['Code', item.code], ['Type', item.type], ['Category', item.category], [isMat ? 'Storage location' : 'Stage', item.where], [isMat ? 'Supplier' : 'Variety', item.extra], ['Rate', `${inr(item.rate)} / ${item.unit}`], ['Stock value', inr(item.value)]].map(([l, v]) => <div key={l}><p className="text-[10px] text-slate-400">{l}</p><p className="font-medium text-slate-800">{v || '–'}</p></div>)}
      </div>
      {isMat ? (<>
        <div className="rounded-xl border border-slate-200 bg-white p-2.5"><h4 className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Stock lots ({lots.length})</h4>
          {lots.length === 0 ? <p className="text-[11.5px] text-slate-400">No lots in stock.</p> : <div className="border border-slate-200 rounded-lg overflow-auto"><table className="w-full"><thead><tr><th className={`${th} text-left`}>Lot</th><th className={`${th} text-right`}>Qty</th><th className={`${th} text-left`}>Received</th><th className={`${th} text-left`}>Expiry</th><th className={`${th} text-left`}>Location</th></tr></thead><tbody>{lots.map((l) => <tr key={l.id} className="border-t border-slate-100"><td className={`${td} font-mono text-[11.5px]`}>{l.lotNo}</td><td className={`${td} text-right tabular-nums`}>{num(l.qty, 2)}</td><td className={td}>{fmtDate(l.receivedDate)}</td><td className={td}>{l.expiryDate ? fmtDate(l.expiryDate) : '–'}</td><td className={td}>{loc(l.locationId)}</td></tr>)}</tbody></table></div>}</div>
        <div className="rounded-xl border border-slate-200 bg-white p-2.5"><h4 className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Recent movements</h4>
          {moves.length === 0 ? <p className="text-[11.5px] text-slate-400">No movements yet.</p> : <ol className="space-y-1">{moves.map((m) => <li key={m.id} className="flex items-center justify-between text-[11.5px] border-b border-slate-50 pb-1 last:border-0"><span><b className="font-semibold text-slate-700">{m.type}</b> <span className="text-slate-400">· {m.reference || '–'}</span></span><span className="text-slate-500 tabular-nums">{num(m.qty, 2)} {item.unit} · {fmtDate(m.date)}</span></li>)}</ol>}</div>
      </>) : (
        <div className="rounded-xl border border-slate-200 bg-white p-2.5"><h4 className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Batch-wise stage position</h4>
          <div className="border border-slate-200 rounded-lg overflow-auto"><table className="w-full"><thead><tr><th className={`${th} text-left`}>Batch</th>{['Lab', 'Hardening', 'QC', 'Saleable', 'Reserved', 'Sent'].map((h) => <th key={h} className={`${th} text-right`}>{h}</th>)}</tr></thead><tbody>{batches.map((b) => <tr key={b.id} className="border-t border-slate-100"><td className={`${td} font-mono text-[11.5px]`}><Link className="text-primary-600 hover:underline" to={`/batches/${b.id}`}>{b.id}</Link></td>{[b.lab, b.hard, b.qc, b.saleable, b.reserved, b.disp].map((v, i) => <td key={i} className={`${td} text-right tabular-nums ${v ? 'text-slate-800' : 'text-slate-300'}`}>{num(v)}</td>)}</tr>)}</tbody></table></div></div>
      )}
      <Link to={item.link} className="inline-flex items-center gap-1 text-[12px] text-primary-600 font-medium hover:underline"><ExternalLink size={12} />Open in {isMat ? 'Raw Materials' : 'Products'} master to edit</Link>
    </div>
  );
}

export default function ItemMaster() {
  const v = useDb(); const [q, setQ] = useState(''); const [type, setType] = useState(''); const [cat, setCat] = useState(''); const [st, setSt] = useState(''); const [sort, setSort] = useState({ k: 'code', d: 1 }); const [open, setOpen] = useState(null);
  const p = useMemo(() => pipeline(), [v]); const items = useMemo(() => buildItems(p), [p, v]); // eslint-disable-line
  const cats = useMemo(() => [...new Set(items.filter((i) => !type || i.type === type).map((i) => i.category))].sort(), [items, type]);
  const rows = useMemo(() => items.filter((i) => (!type || i.type === type) && (!cat || i.category === cat) && (!st || i.status === st) && (!q || `${i.code} ${i.name} ${i.category}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => { const x = a[sort.k], y = b[sort.k]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''))) * sort.d; }), [items, q, type, cat, st, sort]);
  const raw = items.filter((i) => i.type === 'Raw Material'); const low = raw.filter((i) => ['Low Stock', 'Out of Stock'].includes(i.status));
  const pipeTotal = STAGES.reduce((s, [k]) => s + p[k], 0) || 1;
  const hd = (k, label, right) => <th className={`${th} ${right ? 'text-right' : 'text-left'} cursor-pointer hover:text-slate-700`} onClick={() => setSort({ k, d: sort.k === k ? -sort.d : 1 })}><span className="inline-flex items-center gap-1">{label}<ArrowUpDown size={10} className={sort.k === k ? 'text-primary-600' : 'text-slate-300'} /></span></th>;
  return (
    <div className="space-y-2">
      <PageHeader title="Item Master" description="Every item in one place: raw materials and plantlets, with stock and stage" icon={Boxes}>
        <Link to="/master/materials?new=1" className="btn-outline"><Plus size={13} />Raw Material</Link><Link to="/master/products?new=1" className="btn-primary"><Plus size={13} />Product / Plantlet</Link>
      </PageHeader>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        <Tile icon={Layers} label="Total items" value={items.length} tone="blue" sub={`${raw.length} materials · ${items.length - raw.length} plantlet SKUs`} /><Tile icon={FlaskConical} label="Raw materials" value={raw.length} tone="slate" sub={`${new Set(raw.map((r) => r.category)).size} categories`} /><Tile icon={Sprout} label="Saleable plantlets" value={num(p.saleable)} tone="green" sub={`${num(p.reserved)} reserved`} />
        <Tile icon={AlertTriangle} label="Low / out of stock" value={low.length} tone={low.length ? 'red' : 'green'} sub="raw materials" /><Tile icon={IndianRupee} label="Raw material value" value={inr(raw.reduce((s, r) => s + r.value, 0))} tone="amber" sub="at purchase rate" />
      </div>
      <div className="card px-3 py-2">
        <div className="flex items-center justify-between mb-1.5"><h3 className="text-[12.5px] font-semibold text-navy-800 flex items-center gap-2"><span className="w-1 h-3.5 rounded-full bg-primary-500" />Plantlet pipeline – where your plants are right now</h3><span className="text-[11px] text-slate-400">{num(pipeTotal)} plantlets across all batches</span></div>
        <div className="flex h-2.5 rounded-full overflow-hidden bg-slate-100 mb-2">{STAGES.map(([k, , c]) => p[k] > 0 && <span key={k} className={c} style={{ width: `${(p[k] / pipeTotal) * 100}%` }} title={`${k}: ${p[k]}`} />)}</div>
        <div className="grid grid-cols-2 md:grid-cols-7 gap-1.5">{STAGES.map(([k, label, c]) => <div key={k} className="rounded-lg border border-slate-200 px-2 py-1"><p className="flex items-center gap-1.5 text-[10px] text-slate-500 leading-tight"><span className={`w-2 h-2 rounded-full ${c}`} />{label}</p><p className="text-[15px] font-bold tabular-nums text-navy-800 leading-tight">{num(p[k])}</p></div>)}</div>
      </div>
      <div className="card">
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-slate-100">
          <div className="relative"><Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input !pl-8 !w-[220px]" placeholder="Search code, item, category…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">{[['', 'All'], ['Raw Material', 'Raw Materials'], ['Plantlet', 'Plantlets']].map(([k, l]) => <button key={k} onClick={() => { setType(k); setCat(''); }} className={`px-2.5 h-6 rounded-md text-[11.5px] font-medium ${type === k ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}>{l}</button>)}</div>
          <select className="input !w-[160px]" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input !w-[130px]" value={st} onChange={(e) => setSt(e.target.value)}><option value="">All status</option>{['OK', 'Low Stock', 'Out of Stock', 'All Reserved', 'Inactive'].map((c) => <option key={c}>{c}</option>)}</select>
          {(q || type || cat || st) && <button className="btn-ghost" onClick={() => { setQ(''); setType(''); setCat(''); setSt(''); }}><X size={12} />Clear</button>}
          <span className="ml-auto text-[11px] text-slate-400">{rows.length} of {items.length} items</span>
        </div>
        <div className="overflow-auto max-h-[calc(100vh-420px)] min-h-[200px]">
          <table className="w-full"><thead className="sticky top-0 z-10"><tr>{hd('code', 'Code')}{hd('name', 'Item')}{hd('type', 'Type')}{hd('category', 'Category')}<th className={`${th} text-left`}>Unit</th>{hd('stock', 'On hand', true)}{hd('reserved', 'Reserved', true)}{hd('avail', 'Available', true)}{hd('min', 'Min', true)}{hd('rate', 'Rate', true)}{hd('value', 'Value', true)}{hd('status', 'Status')}<th className={`${th} text-left`}>Stage / Location</th></tr></thead>
            <tbody>{rows.map((i) => { const pc = i.min ? Math.min(100, (i.stock / (i.min * 2)) * 100) : 0; return (
              <tr key={i.key} onClick={() => setOpen(i)} className="border-t border-slate-100 hover:bg-primary-50/40 cursor-pointer">
                <td className={`${td} font-mono text-[11.5px] text-slate-600`}>{i.code}</td>
                <td className={`${td} font-medium text-slate-800 max-w-[280px] truncate`} title={i.name}>{i.name}</td>
                <td className={td}><span className={`inline-flex items-center gap-1 text-[10.5px] font-medium rounded-full px-2 py-0.5 ${i.type === 'Plantlet' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'}`}>{i.type === 'Plantlet' ? <Sprout size={10} /> : <FlaskConical size={10} />}{i.type}</span></td>
                <td className={`${td} text-slate-600`}>{i.category}</td><td className={`${td} text-slate-500`}>{i.unit}</td>
                <td className={`${td} text-right`}><span className="font-semibold tabular-nums text-navy-800">{num(i.stock, 2)}</span>{i.min != null && <span className="block h-1 w-14 ml-auto mt-0.5 rounded-full bg-slate-100 overflow-hidden"><span className={`block h-full ${i.status === 'OK' ? 'bg-emerald-400' : 'bg-red-400'}`} style={{ width: `${pc}%` }} /></span>}</td>
                <td className={`${td} text-right tabular-nums ${i.reserved ? 'text-violet-600 font-medium' : 'text-slate-300'}`}>{num(i.reserved, 2)}</td><td className={`${td} text-right tabular-nums font-semibold ${i.avail > 0 ? 'text-emerald-700' : 'text-red-500'}`}>{num(i.avail, 2)}</td><td className={`${td} text-right tabular-nums text-slate-500`}>{i.min != null ? num(i.min) : '–'}</td>
                <td className={`${td} text-right tabular-nums`}>{inr(i.rate)}</td><td className={`${td} text-right tabular-nums font-medium`}>{inr(i.value)}</td>
                <td className={td}><Badge>{i.status}</Badge></td><td className={`${td} text-slate-600 max-w-[190px] truncate`} title={i.where}>{i.where || '–'}</td>
              </tr>); })}
              {rows.length === 0 && <tr><td colSpan={13} className="py-10 text-center text-xs text-slate-400">No items match your filters.</td></tr>}</tbody>
          </table>
        </div>
      </div>
      <Drawer open={!!open} onClose={() => setOpen(null)} title={open ? open.name : ''} description={open ? `${open.type} · ${open.category}` : ''} recordId={open && open.code} width="sm:w-[640px]">{open && <Detail item={open} onClose={() => setOpen(null)} />}</Drawer>
    </div>
  );
}
