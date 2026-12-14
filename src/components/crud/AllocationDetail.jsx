import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock, Boxes, ClipboardList, Truck, Hourglass, CheckCircle2, Lock, Sprout, UserRound, Phone, MapPin, CalendarDays } from 'lucide-react';
import Badge from '../ui/Badge';
import { dataService as ds } from '../../services/dataService';
import { orderService } from '../../services/orderService';
import { batchService } from '../../services/batchService';
import { saleSummary } from '../../lib/sales';
import { fmtDate, fmtDateTime, inr, num } from '../../lib/format';
import { useDb } from '../../context/hooks';

const card = 'rounded-xl border border-slate-200 bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]';
const th = 'px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 bg-slate-50 whitespace-nowrap';
const td = 'px-2 py-1 text-[12px] whitespace-nowrap';
const Head = ({ icon: Icon, children, count }) => <h3 className="flex items-center gap-1.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500"><span className="w-5 h-5 rounded-md bg-primary-50 text-primary-600 grid place-items-center"><Icon size={12} /></span>{children}{count != null && <span className="text-slate-400 font-medium normal-case tracking-normal">({count})</span>}</h3>;
const Row = ({ label, children, title }) => <div className="flex items-center justify-between gap-3 py-[5px] border-t border-slate-100 first:border-0 text-[12px]"><span className="text-slate-400 shrink-0">{label}</span><span className="font-medium text-slate-800 truncate text-right" title={title}>{children || '–'}</span></div>;
const Field = ({ label, children }) => <div className="min-w-0"><dt className="text-[10px] text-slate-400 leading-tight">{label}</dt><dd className="text-[12px] font-medium text-slate-800 break-words">{children || '–'}</dd></div>;
const TONES = { slate: 'bg-slate-50 border-slate-200', blue: 'bg-sky-50/70 border-sky-100', green: 'bg-emerald-50/70 border-emerald-100', amber: 'bg-amber-50/70 border-amber-100', violet: 'bg-violet-50/70 border-violet-100' };
const Tile = ({ label, value, icon: Icon, tone = 'slate' }) => <div className={`rounded-lg border px-2.5 py-1.5 ${TONES[tone]}`}><p className="flex items-center gap-1 text-[10px] font-medium text-slate-500 leading-tight"><Icon size={11} />{label}</p><p className="text-[14px] font-bold tabular-nums text-navy-800 leading-tight mt-0.5">{value}</p></div>;

export default function AllocationDetail({ row }) {
  useDb(); const [log, setLog] = useState(false);
  const o = ds.get('salesOrders', row.orderId) || {}; const cu = ds.get('customers', o.customerId) || {};
  const disp = ds.list('dispatches').filter((d) => d.allocationId === row.id);
  const sent = disp.filter((d) => ['Dispatched', 'Delivered'].includes(d.status)).reduce((s, d) => s + d.qty, 0); const packed = disp.filter((d) => d.status === 'Packed').reduce((s, d) => s + d.qty, 0);
  const left = Math.max(0, row.qty - sent - packed); const sm = batchService.summary(row.batchId); const orderLeft = Math.max(0, (o.qty || 0) - orderService.allocated(row.orderId));
  const addr = [cu.village, cu.taluka, cu.district].filter(Boolean).join(', ');
  const logs = ds.list('auditLogs').filter((l) => l.entity === 'batchAllocations' && l.recordId === row.id).sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 8);
  return (
    <div className="space-y-2">
      <div className={`${card} !p-0 overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 px-3.5 py-2.5 bg-gradient-to-r from-primary-50/60 via-white to-white">
          <span className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 border border-primary-100 grid place-items-center shrink-0"><Boxes size={18} /></span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap"><p className="text-[15px] font-bold text-navy-800 leading-tight truncate">{cu.name || row.orderId}</p><Badge>{row.status}</Badge></div>
            <p className="text-[11.5px] text-slate-500 mt-0.5 truncate">{row.id} · Order <Link to={`/sales/orders?view=${row.orderId}`} className="text-primary-600 hover:underline">{row.orderId}</Link> · Batch {row.batchId} · {fmtDate(row.date)}</p>
          </div>
          <div className="text-right rounded-xl bg-primary-50 border border-primary-100 px-3.5 py-1.5"><p className="text-[10px] font-semibold uppercase tracking-wider text-primary-600">Allocated</p><p className="text-[21px] font-extrabold leading-tight tabular-nums text-primary-800">{num(row.qty)}</p></div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5 border-t border-slate-100 p-2">
          <Tile label="Dispatched" value={num(sent)} icon={Truck} tone="green" /><Tile label="Packed (pending)" value={num(packed)} icon={Lock} tone="violet" /><Tile label="Left to dispatch" value={num(left)} icon={Hourglass} tone="amber" /><Tile label="Order still unallocated" value={num(orderLeft)} icon={ClipboardList} tone="blue" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 items-stretch">
        <section className={card}><Head icon={UserRound}>Order · {o.id}</Head>
          <div className="grid grid-cols-3 gap-1 mb-1"><Tile label="Order qty" value={num(o.qty)} icon={ClipboardList} tone="blue" /><Tile label="Order value" value={inr(o.total)} icon={Boxes} /><Tile label="Balance due" value={inr(orderService.balance(row.orderId))} icon={Hourglass} tone="amber" /></div>
          <Row label="Products" title={saleSummary(o)}>{saleSummary(o)}</Row><Row label="Order status"><Badge>{o.status}</Badge></Row><Row label="Mobile">{cu.mobile}</Row><Row label="Deliver to" title={addr}>{addr}</Row>
        </section>
        <section className={card}><Head icon={Sprout}>Batch · {row.batchId}</Head>
          <div className="grid grid-cols-3 gap-1 mb-1"><Tile label="QC approved" value={num(sm.approvedTotal)} icon={CheckCircle2} tone="blue" /><Tile label="Reserved" value={num(sm.reserved)} icon={Lock} tone="violet" /><Tile label="Saleable" value={num(sm.saleable)} icon={Boxes} tone="green" /></div>
          <Row label="Variety">{(sm.batch || {}).variety}</Row><Row label="Stage">{sm.stage}</Row><Row label="Total dispatched">{num(sm.dispatched)}</Row><Row label="Active allocations">{sm.allocs.length}</Row>
        </section>
      </div>
      <section className={card}><Head icon={Truck} count={disp.length}>Dispatches from this allocation</Head>
        {disp.length === 0 ? <p className="text-[11.5px] text-slate-400">No dispatch created yet. Create one from Packaging & Dispatch → Dispatch Notes.</p> : <div className="border border-slate-200 rounded-lg overflow-auto"><table className="w-full"><thead><tr>{['Dispatch', 'Date', 'Transporter', 'Vehicle', '>Qty', 'Status'].map((h) => <th key={h} className={`${th} ${h.startsWith('>') ? 'text-right' : 'text-left'}`}>{h.replace('>', '')}</th>)}</tr></thead><tbody>{disp.map((d) => <tr key={d.id} className="border-t border-slate-100"><td className={`${td} font-mono text-[11.5px]`}>{d.id}</td><td className={td}>{fmtDate(d.dispatchDate)}</td><td className={td}>{d.transporter || '–'}</td><td className={td}>{d.vehicleNo || '–'}</td><td className={`${td} text-right tabular-nums`}>{num(d.qty)}</td><td className={td}><Badge>{d.status}</Badge></td></tr>)}</tbody></table></div>}
      </section>
      <section className={`${card} !py-1.5`}>
        <button className="w-full flex items-center justify-between" onClick={() => setLog(!log)}><span className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500"><span className="w-5 h-5 rounded-md bg-primary-50 text-primary-600 grid place-items-center"><Clock size={12} /></span>Activity timeline <span className="text-slate-400 font-medium normal-case tracking-normal">({logs.length})</span></span><ChevronRight size={14} className={`text-slate-400 transition-transform ${log ? 'rotate-90' : ''}`} /></button>
        {log && (logs.length === 0 ? <p className="text-xs text-slate-400 mt-2">No activity recorded yet.</p> : <ol className="mt-2 space-y-1.5">{logs.map((l) => <li key={l.id} className="flex items-baseline justify-between gap-3 text-[11.5px]"><span className="text-slate-700"><b className="font-semibold">{l.action}</b> <span className="text-slate-500">{l.summary}</span> <span className="text-slate-400">by {l.user}</span></span><span className="text-[10.5px] text-slate-400 shrink-0">{fmtDateTime(l.ts)}</span></li>)}</ol>)}
      </section>
    </div>
  );
}
