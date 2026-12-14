import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock, Truck, PackageCheck, Check, MapPin, Phone, StickyNote, Boxes, UserRound, ClipboardList, Hourglass } from 'lucide-react';
import Badge from '../ui/Badge';
import { dataService as ds } from '../../services/dataService';
import { orderService } from '../../services/orderService';
import { fmtDate, fmtDateTime, num } from '../../lib/format';
import { useDb } from '../../context/hooks';

const card = 'rounded-xl border border-slate-200 bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]';
const Head = ({ icon: Icon, children }) => <h3 className="flex items-center gap-1.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500"><span className="w-5 h-5 rounded-md bg-primary-50 text-primary-600 grid place-items-center"><Icon size={12} /></span>{children}</h3>;
const Field = ({ label, children }) => <div className="min-w-0"><dt className="text-[10px] text-slate-400 leading-tight">{label}</dt><dd className="text-[12px] font-medium text-slate-800 break-words">{children || '–'}</dd></div>;
const TONES = { slate: 'bg-slate-50 border-slate-200', blue: 'bg-sky-50/70 border-sky-100', green: 'bg-emerald-50/70 border-emerald-100', amber: 'bg-amber-50/70 border-amber-100' };
const Tile = ({ label, value, icon: Icon, tone = 'slate' }) => <div className={`rounded-lg border px-2.5 py-1.5 ${TONES[tone]}`}><p className="flex items-center gap-1 text-[10px] font-medium text-slate-500 leading-tight"><Icon size={11} />{label}</p><p className="text-[14px] font-bold tabular-nums text-navy-800 leading-tight mt-0.5">{value}</p></div>;

export default function DispatchDetail({ row }) {
  useDb(); const [log, setLog] = useState(false);
  const o = ds.get('salesOrders', row.orderId) || {}; const cu = ds.get('customers', o.customerId) || {}; const pk = row.packingListId ? ds.get('packingLists', row.packingListId) : null;
  const i = orderService.dispatchInfo(row.orderId, row.allocationId, null) || { ordered: 0, done: 0, packed: 0, remaining: 0 };
  const cancelled = row.status === 'Cancelled'; const idx = { Packed: 0, Dispatched: 1, Delivered: 2 }[row.status] ?? -1;
  const steps = [['Packed', 'Packed', row.date || row.dispatchDate, PackageCheck], ['Dispatched', 'Dispatched', row.dispatchDate, Truck], ['Delivered', 'Delivered', row.deliveredDate, Check]];
  const logs = ds.list('auditLogs').filter((l) => l.entity === 'dispatches' && l.recordId === row.id).sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 8);
  const addr = [cu.village, cu.taluka, cu.district].filter(Boolean).join(', ');
  return (
    <div className="space-y-2">
      <div className={`${card} !p-0 overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 px-3.5 py-2.5 bg-gradient-to-r from-primary-50/60 via-white to-white">
          <span className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 border border-primary-100 grid place-items-center shrink-0"><Truck size={18} /></span>
          <div className="min-w-0 flex-1"><div className="flex items-center gap-2 flex-wrap"><p className="text-[15px] font-bold text-navy-800 leading-tight truncate">{cu.name || '–'}</p><Badge>{row.status}</Badge></div><p className="text-[11.5px] text-slate-500 mt-0.5 truncate">{row.id} · Order <Link to={`/sales/orders?view=${row.orderId}`} className="text-primary-600 hover:underline">{row.orderId}</Link> · Batch {row.batchId}</p></div>
          <div className="text-right rounded-xl bg-primary-50 border border-primary-100 px-3.5 py-1.5"><p className="text-[10px] font-semibold uppercase tracking-wider text-primary-600">Dispatch qty</p><p className="text-[21px] font-extrabold leading-tight tabular-nums text-primary-800">{num(row.qty)}</p></div>
        </div>
        <div className="border-t border-slate-100 px-4 py-2.5 flex items-center">
          {cancelled ? <p className="text-[12px] text-red-600 font-medium">This dispatch was cancelled.</p> : steps.map(([k, label, date, Icon], n) => (
            <div key={k} className="flex items-center flex-1 last:flex-none"><div className="flex items-center gap-2"><span className={`w-7 h-7 rounded-full grid place-items-center border ${n <= idx ? 'bg-emerald-50 border-emerald-300 text-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-300'}`}><Icon size={13} /></span><div className="leading-tight"><p className={`text-[11.5px] font-semibold ${n <= idx ? 'text-navy-800' : 'text-slate-400'}`}>{label}</p><p className="text-[10.5px] text-slate-400">{n <= idx && date ? fmtDate(date) : n === idx + 1 && k === 'Delivered' && row.expectedDelivery ? `exp. ${fmtDate(row.expectedDelivery)}` : 'Pending'}</p></div></div>{n < 2 && <span className={`flex-1 h-0.5 mx-3 rounded ${n < idx ? 'bg-emerald-300' : 'bg-slate-200'}`} />}</div>))}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-start">
        <section className={`lg:col-span-7 ${card}`}>
          <Head icon={Truck}>Transport details</Head>
          <dl className="grid grid-cols-2 md:grid-cols-3 gap-x-3 gap-y-2"><Field label="Transporter">{row.transporter}</Field><Field label="Vehicle no.">{row.vehicleNo}</Field><Field label="LR / Tracking">{row.lrNo}</Field><Field label="Dispatch date">{row.dispatchDate ? fmtDate(row.dispatchDate) : ''}</Field><Field label="Expected delivery">{row.expectedDelivery ? fmtDate(row.expectedDelivery) : ''}</Field><Field label="Delivered on">{row.deliveredDate ? fmtDate(row.deliveredDate) : ''}</Field><Field label="Allocation">{row.allocationId}</Field><Field label="Packing list">{pk ? pk.id : row.packingListId}</Field><Field label="Proof of delivery">{row.pod}</Field></dl>
          {row.remarks && <p className="mt-2 flex gap-1.5 text-[11.5px] text-slate-600 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5"><StickyNote size={12} className="text-slate-400 mt-0.5 shrink-0" /><span>{row.remarks}</span></p>}
        </section>
        <div className="lg:col-span-5 space-y-2">
          <section className={card}><Head icon={UserRound}>Deliver to</Head><dl className="grid grid-cols-2 gap-x-3 gap-y-1.5"><Field label="Customer">{cu.name}</Field><Field label="Mobile">{cu.mobile && <span className="inline-flex items-center gap-1"><Phone size={10} />{cu.mobile}</span>}</Field><div className="col-span-2"><Field label="Location">{addr && <span className="inline-flex items-start gap-1"><MapPin size={11} className="mt-0.5 shrink-0" />{addr}</span>}</Field></div></dl></section>
          <section className={card}><Head icon={Boxes}>Order progress</Head><div className="grid grid-cols-4 gap-1"><Tile label="Ordered" value={num(i.ordered)} icon={ClipboardList} tone="blue" /><Tile label="Sent" value={num(i.done)} icon={Truck} tone="green" /><Tile label="Packed" value={num(i.packed)} icon={PackageCheck} /><Tile label="Left" value={num(i.remaining)} icon={Hourglass} tone="amber" /></div></section>
        </div>
      </div>
      <section className={`${card} !py-1.5`}>
        <button className="w-full flex items-center justify-between" onClick={() => setLog(!log)}><span className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500"><span className="w-5 h-5 rounded-md bg-primary-50 text-primary-600 grid place-items-center"><Clock size={12} /></span>Activity timeline <span className="text-slate-400 font-medium normal-case tracking-normal">({logs.length})</span></span><ChevronRight size={14} className={`text-slate-400 transition-transform ${log ? 'rotate-90' : ''}`} /></button>
        {log && (logs.length === 0 ? <p className="text-xs text-slate-400 mt-2">No activity recorded yet.</p> : <ol className="mt-2 space-y-1.5">{logs.map((l) => <li key={l.id} className="flex items-baseline justify-between gap-3 text-[11.5px]"><span className="text-slate-700"><b className="font-semibold">{l.action}</b> <span className="text-slate-500">{l.summary}</span> <span className="text-slate-400">by {l.user}</span></span><span className="text-[10.5px] text-slate-400 shrink-0">{fmtDateTime(l.ts)}</span></li>)}</ol>)}
      </section>
    </div>
  );
}
