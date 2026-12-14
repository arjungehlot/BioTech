import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock, FileText, ShoppingCart, Phone, MapPin, PackageCheck, Truck, Wallet, StickyNote, Layers, Receipt, Percent, Landmark, CheckCircle2, AlertCircle, Boxes, CalendarClock, UserRound } from 'lucide-react';
import Badge from '../ui/Badge';
import { dataService as ds } from '../../services/dataService';
import { orderService } from '../../services/orderService';
import { saleItems } from '../../lib/sales';
import { lineAmount, poTotals } from '../../lib/po';
import { fmtDate, fmtDateTime, inr, num } from '../../lib/format';
import { useDb } from '../../context/hooks';

const th = 'px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 bg-slate-50 whitespace-nowrap';
const td = 'px-2 py-1 text-[12px] whitespace-nowrap';
const card = 'rounded-xl border border-slate-200 bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]';
const Head = ({ icon: Icon, children, count }) => <h3 className="flex items-center gap-1.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500"><span className="w-5 h-5 rounded-md bg-primary-50 text-primary-600 grid place-items-center"><Icon size={12} /></span>{children}{count != null && <span className="text-slate-400 font-medium normal-case tracking-normal">({count})</span>}</h3>;
const TONES = { slate: 'bg-slate-50 border-slate-200 text-slate-500 [&_p:last-child]:text-navy-800', amber: 'bg-amber-50/70 border-amber-100 text-amber-600 [&_p:last-child]:text-amber-700', green: 'bg-emerald-50/70 border-emerald-100 text-emerald-600 [&_p:last-child]:text-emerald-700', red: 'bg-red-50/70 border-red-100 text-red-500 [&_p:last-child]:text-red-600', blue: 'bg-sky-50/70 border-sky-100 text-sky-600 [&_p:last-child]:text-sky-700' };
const Mini = ({ label, value, icon: Icon, tone = 'slate' }) => <div className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${TONES[tone]}`}><span className="w-6 h-6 rounded-md bg-white/80 grid place-items-center shrink-0 shadow-sm"><Icon size={13} /></span><div className="min-w-0"><p className="text-[10px] font-medium text-slate-500 leading-tight">{label}</p><p className="text-[13.5px] font-bold tabular-nums leading-tight truncate">{value}</p></div></div>;
const Field = ({ label, children }) => <div className="min-w-0"><dt className="text-[10px] text-slate-400 leading-tight">{label}</dt><dd className="text-[12px] font-medium text-slate-800 break-words">{children || '–'}</dd></div>;
const Bar = ({ label, val, max, color }) => { const pc = max ? Math.min(100, (val / max) * 100) : 0; return <div><div className="flex justify-between text-[11px] mb-0.5"><span className="text-slate-500">{label}</span><span className="font-semibold text-slate-700 tabular-nums">{num(val)} <span className="text-slate-400 font-normal">/ {num(max)}</span></span></div><div className="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full rounded-full ${color}`} style={{ width: `${pc}%` }} /></div></div>; };
const Mini2 = ({ heads, rows, empty }) => rows.length === 0 ? <p className="text-[11.5px] text-slate-400">{empty}</p> : <div className="border border-slate-200 rounded-lg overflow-auto"><table className="w-full"><thead><tr>{heads.map((h, i) => <th key={h} className={`${th} ${h.startsWith('>') ? 'text-right' : 'text-left'}`}>{h.replace('>', '')}</th>)}</tr></thead><tbody>{rows.map((r, k) => <tr key={k} className="border-t border-slate-100">{r.map((c, i) => <td key={i} className={`${td} ${heads[i].startsWith('>') ? 'text-right tabular-nums' : ''}`}>{c}</td>)}</tr>)}</tbody></table></div>;

export default function SalesDocDetail({ cfg, row }) {
  useDb(); const [log, setLog] = useState(false);
  const isOrder = cfg.docKind === 'order'; const coll = cfg.collection;
  const cu = ds.get('customers', row.customerId) || {}; const items = saleItems(row); const t = poTotals(items.map((i) => ({ ...i })));
  const total = row.total ?? t.total; const qty = items.reduce((s, i) => s + (Number(i.qty) || 0), 0);
  const logs = ds.list('auditLogs').filter((l) => l.entity === coll && l.recordId === row.id).sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 8);
  const addr = [cu.village, cu.taluka, cu.district].filter(Boolean).join(', ');
  // order extras
  const allocs = isOrder ? ds.list('batchAllocations').filter((a) => a.orderId === row.id) : []; const disp = isOrder ? ds.list('dispatches').filter((d) => d.orderId === row.id) : [];
  const recs = isOrder ? ds.list('payments').filter((p) => p.type === 'Receipt' && p.orderId === row.id) : []; const inv = isOrder ? ds.list('invoices').find((i) => i.orderId === row.id) : null;
  const paid = isOrder ? orderService.paid(row.id) : 0; const balance = isOrder ? orderService.balance(row.id) : 0;
  const allocated = isOrder ? orderService.allocated(row.id) : 0; const dispatched = isOrder ? orderService.dispatched(row.id) : 0; const delivered = isOrder ? orderService.delivered(row.id) : 0;
  const conv = !isOrder ? ds.list('salesOrders').find((o) => String(o.notes || '').includes(row.id)) : null;
  const days = !isOrder && row.validUntil ? Math.ceil((Date.parse(row.validUntil) - Date.now()) / 864e5) : null;
  return (
    <div className="space-y-2">
      <div className={`${card} !p-0 overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 px-3.5 py-2.5 bg-gradient-to-r from-primary-50/60 via-white to-white">
          <span className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 border border-primary-100 grid place-items-center shrink-0">{isOrder ? <ShoppingCart size={18} /> : <FileText size={18} />}</span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap"><p className="text-[15px] font-bold text-navy-800 leading-tight truncate">{cu.name || row.customerId}</p><Badge>{row.status}</Badge>{cu.customerType && <span className="text-[10.5px] font-medium text-slate-500 bg-slate-100 rounded-full px-2 py-0.5">{cu.customerType}</span>}</div>
            <p className="text-[11.5px] text-slate-500 mt-0.5 truncate">{row.id} · {fmtDate(row.date)}{isOrder ? (row.expectedDispatch ? ` · dispatch by ${fmtDate(row.expectedDispatch)}` : '') : (row.validUntil ? ` · valid until ${fmtDate(row.validUntil)}` : '')}</p>
            <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-3 flex-wrap">{cu.mobile && <span className="inline-flex items-center gap-1"><Phone size={10} />{cu.mobile}</span>}{addr && <span className="inline-flex items-center gap-1"><MapPin size={10} />{addr}</span>}</p>
          </div>
          <div className="text-right rounded-xl bg-primary-50 border border-primary-100 px-3.5 py-1.5"><p className="text-[10px] font-semibold uppercase tracking-wider text-primary-600">Grand total</p><p className="text-[21px] font-extrabold leading-tight tabular-nums text-primary-800">{inr(total)}</p></div>
        </div>
        <div className={`grid grid-cols-2 ${isOrder ? 'md:grid-cols-7' : 'md:grid-cols-6'} gap-1.5 border-t border-slate-100 p-2 bg-white`}>
          <Mini label="Items" value={items.length} icon={Layers} tone="blue" /><Mini label="Total qty" value={num(qty)} icon={Boxes} /><Mini label="Subtotal" value={inr(t.sub)} icon={Receipt} />
          <Mini label="Discount" value={`− ${inr(t.discount)}`} icon={Percent} tone="amber" /><Mini label="Tax (GST)" value={inr(t.tax)} icon={Landmark} />
          {isOrder ? <><Mini label="Received" value={inr(paid)} icon={CheckCircle2} tone="green" /><Mini label="Balance due" value={inr(balance)} icon={AlertCircle} tone={balance > 0 ? 'red' : 'green'} /></> : <Mini label="Validity" value={days == null ? '–' : days < 0 ? `Expired ${-days}d` : `${days} day${days === 1 ? '' : 's'} left`} icon={CalendarClock} tone={days != null && days < 0 ? 'red' : 'green'} />}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-start">
        <div className="lg:col-span-8 space-y-2">
        <section className={card}>
          <Head icon={PackageCheck} count={items.length}>{isOrder ? 'Products ordered' : 'Items quoted'}</Head>
          <div className="border border-slate-200 rounded-lg overflow-auto">
            <table className="w-full"><thead><tr><th className={`${th} text-left`}>#</th><th className={`${th} text-left`}>Product</th>{['Qty', 'Rate', 'Disc.', 'Tax %', 'Amount'].map((h) => <th key={h} className={`${th} text-right`}>{h}</th>)}</tr></thead>
              <tbody>{items.map((i, k) => { const p = ds.get('products', i.productId) || {}; return <tr key={k} className="border-t border-slate-100 hover:bg-slate-50/70"><td className={`${td} text-slate-400`}>{k + 1}</td><td className={`${td} font-medium text-slate-800`}>{p.name || i.productId}</td><td className={`${td} text-right tabular-nums`}>{num(i.qty)} <span className="text-slate-400">{p.unit}</span></td><td className={`${td} text-right tabular-nums`}>{inr(i.rate)}</td><td className={`${td} text-right tabular-nums text-slate-500`}>{i.discount ? inr(i.discount) : '–'}</td><td className={`${td} text-right tabular-nums text-slate-500`}>{i.taxPct}%</td><td className={`${td} text-right tabular-nums font-semibold text-navy-800`}>{inr(lineAmount(i))}</td></tr>; })}</tbody>
              <tfoot><tr className="border-t border-slate-200 bg-slate-50/70"><td className={`${td} font-semibold text-slate-600`} colSpan={2}>Total</td><td className={`${td} text-right font-semibold tabular-nums`}>{num(qty)}</td><td colSpan={3} /><td className={`${td} text-right font-bold text-navy-800 tabular-nums`}>{inr(total)}</td></tr></tfoot>
            </table>
          </div>
          {row.notes && <p className="mt-2 flex gap-1.5 text-[11.5px] text-slate-600 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5"><StickyNote size={12} className="text-slate-400 mt-0.5 shrink-0" /><span className="whitespace-pre-wrap">{row.notes}</span></p>}
        </section>
        {isOrder && <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <section className={card}><Head icon={Boxes} count={allocs.length}>Batch allocations</Head><Mini2 empty="No batch allocated yet." heads={['Allocation', 'Batch', '>Qty', 'Status']} rows={allocs.map((a) => [<span className="font-mono text-[11.5px]">{a.id}</span>, a.batchId, num(a.qty), <Badge>{a.status}</Badge>])} /></section>
          <section className={card}><Head icon={Truck} count={disp.length}>Dispatches</Head><Mini2 empty="No dispatch created yet." heads={['Dispatch', 'Date', '>Qty', 'Status']} rows={disp.map((d) => [<span className="font-mono text-[11.5px]">{d.id}</span>, fmtDate(d.dispatchDate), num(d.qty), <Badge>{d.status}</Badge>])} /></section>
        </div>}
        </div>

        <div className="lg:col-span-4 space-y-2">
          {isOrder && (<>
            <section className={card}>
              <Head icon={Truck}>Fulfilment</Head>
              <div className="space-y-1.5"><Bar label="Allocated" val={allocated} max={row.qty} color="bg-sky-400" /><Bar label="Dispatched" val={dispatched} max={row.qty} color="bg-violet-400" /><Bar label="Delivered" val={delivered} max={row.qty} color="bg-emerald-400" /></div>
              <p className="mt-1.5 text-[11px] text-slate-500">Remaining to dispatch: <b className="text-amber-700">{num(Math.max(0, row.qty - dispatched))}</b></p>
            </section>
            <section className={card}>
              <Head icon={Wallet} count={recs.length + (row.advance > 0 ? 1 : 0)}>Billing & payments</Head>
              {inv && <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 mb-1.5"><div><p className="font-mono text-[11.5px] font-semibold text-navy-800">{inv.id}</p><p className="text-[10px] text-slate-500">Issued {fmtDate(inv.date)} · due {fmtDate(inv.dueDate)}</p></div><p className="text-[14px] font-bold tabular-nums text-navy-800">{inr(inv.total)}</p></div>}
<Mini2 empty="No payment received yet." heads={['Ref', 'Date', '>Amount']} rows={[...(row.advance > 0 ? [[<span className="text-slate-500">Advance</span>, fmtDate(row.date), inr(row.advance)]] : []), ...recs.map((p) => [<span className="font-mono text-[11.5px]">{p.id}</span>, fmtDate(p.date), inr(p.amount)])]} />
            </section>
          </>)}
          {!isOrder && (
            <section className={card}>
              <Head icon={CalendarClock}>Validity & conversion</Head>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5"><Field label="Quote date">{fmtDate(row.date)}</Field><Field label="Valid until">{row.validUntil ? fmtDate(row.validUntil) : ''}</Field><div className="col-span-2"><Field label="Converted order">{conv ? <Link to={`/sales/orders?view=${conv.id}`} className="text-primary-600 hover:underline">{conv.id}</Link> : 'Not converted yet'}</Field></div></dl>
            </section>
          )}
        </div>
      </div>


      <section className={`${card} !py-1.5`}>
        <button className="w-full flex items-center justify-between" onClick={() => setLog(!log)}><span className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500"><span className="w-5 h-5 rounded-md bg-primary-50 text-primary-600 grid place-items-center"><Clock size={12} /></span>Activity timeline <span className="text-slate-400 font-medium normal-case tracking-normal">({logs.length})</span></span><ChevronRight size={14} className={`text-slate-400 transition-transform ${log ? 'rotate-90' : ''}`} /></button>
        {log && (logs.length === 0 ? <p className="text-xs text-slate-400 mt-2">No activity recorded yet.</p> : <ol className="mt-2 space-y-1.5">{logs.map((l) => <li key={l.id} className="flex items-baseline justify-between gap-3 text-[11.5px]"><span className="text-slate-700"><b className="font-semibold">{l.action}</b> <span className="text-slate-500">{l.summary}</span> <span className="text-slate-400">by {l.user}</span></span><span className="text-[10.5px] text-slate-400 shrink-0">{fmtDateTime(l.ts)}</span></li>)}</ol>)}
      </section>
    </div>
  );
}
