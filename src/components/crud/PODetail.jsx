import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock, ShoppingCart, Phone, Truck, Wallet, PackageCheck, StickyNote, Layers, Receipt, Percent, Landmark, CheckCircle2, AlertCircle } from 'lucide-react';
import Badge from '../ui/Badge';
import { dataService as ds } from '../../services/dataService';
import { financeService } from '../../services/financeService';
import { poItems, lineAmount, poTotals } from '../../lib/po';
import { fmtDate, fmtDateTime, inr, num } from '../../lib/format';
import { useDb } from '../../context/hooks';

const Head = ({ icon: Icon, children, count, right }) => <div className="flex items-center justify-between mb-1.5"><h3 className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500"><span className="w-5 h-5 rounded-md bg-primary-50 text-primary-600 grid place-items-center"><Icon size={12} /></span>{children}{count != null && <span className="text-slate-400 font-medium normal-case tracking-normal">({count})</span>}</h3>{right}</div>;
const TONES = { slate: 'bg-slate-50 border-slate-200 text-slate-500 [&_p:last-child]:text-navy-800', amber: 'bg-amber-50/70 border-amber-100 text-amber-600 [&_p:last-child]:text-amber-700', green: 'bg-emerald-50/70 border-emerald-100 text-emerald-600 [&_p:last-child]:text-emerald-700', red: 'bg-red-50/70 border-red-100 text-red-500 [&_p:last-child]:text-red-600', blue: 'bg-sky-50/70 border-sky-100 text-sky-600 [&_p:last-child]:text-sky-700' };
const Mini = ({ label, value, icon: Icon, tone = 'slate' }) => <div className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${TONES[tone]}`}><span className="w-6 h-6 rounded-md bg-white/80 grid place-items-center shrink-0 shadow-sm"><Icon size={13} /></span><div className="min-w-0"><p className="text-[10px] font-medium text-slate-500 leading-tight">{label}</p><p className="text-[13.5px] font-bold tabular-nums leading-tight truncate">{value}</p></div></div>;
const Field = ({ label, children }) => <div className="min-w-0"><dt className="text-[10px] text-slate-400 leading-tight">{label}</dt><dd className="text-[12px] font-medium text-slate-800 break-words">{children || '–'}</dd></div>;
const th = 'px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 bg-slate-50 whitespace-nowrap';
const td = 'px-2 py-1 text-[12px] whitespace-nowrap';

export default function PODetail({ row }) {
  useDb(); const [log, setLog] = useState(false);
  const sup = ds.get('suppliers', row.supplierId) || {}; const items = poItems(row); const t = poTotals(items);
  const grns = ds.list('goodsReceipts').filter((g) => g.poId === row.id); const pays = ds.list('payments').filter((x) => x.poId === row.id);
  const paid = financeService.poPaid(row.id); const balance = Math.max(0, (row.total || t.total) - paid);
  const recvd = (id) => grns.filter((g) => g.status === 'Completed' && (g.materialId || row.materialId) === id).reduce((s, g) => s + g.receivedQty, 0);
  const logs = ds.list('auditLogs').filter((l) => l.entity === 'purchaseOrders' && l.recordId === row.id).sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 8);
  const card = 'rounded-xl border border-slate-200 bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]';
  return (
    <div className="space-y-2">
      {/* Summary card */}
      <div className={`${card} !p-0 overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 px-3.5 py-2.5 bg-gradient-to-r from-primary-50/60 via-white to-white">
          <span className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 border border-primary-100 grid place-items-center shrink-0"><ShoppingCart size={18} /></span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap"><p className="text-[15px] font-bold text-navy-800 leading-tight truncate">{sup.name || row.supplierId}</p><Badge>{row.approvalStatus}</Badge><Badge>{row.receiptStatus}</Badge></div>
            <p className="text-[11.5px] text-slate-500 mt-0.5 truncate">{row.id} · {fmtDate(row.date)}{row.paymentTerms ? ` · ${row.paymentTerms}` : ''}{row.expectedDate ? ` · due ${fmtDate(row.expectedDate)}` : ''}</p>
          </div>
          <div className="text-right rounded-xl bg-primary-50 border border-primary-100 px-3.5 py-1.5"><p className="text-[10px] font-semibold uppercase tracking-wider text-primary-600">Grand total</p><p className="text-[21px] font-extrabold leading-tight tabular-nums text-primary-800">{inr(row.total ?? t.total)}</p></div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-1.5 border-t border-slate-100 p-2 bg-white">
          <Mini label="Items" value={items.length} icon={Layers} tone="blue" /><Mini label="Subtotal" value={inr(t.sub)} icon={Receipt} />
          <Mini label="Discount" value={`− ${inr(t.discount)}`} icon={Percent} tone="amber" /><Mini label="Tax (GST)" value={inr(t.tax)} icon={Landmark} />
          <Mini label="Paid" value={inr(paid)} icon={CheckCircle2} tone="green" /><Mini label="Balance" value={inr(balance)} icon={AlertCircle} tone={balance > 0 ? 'red' : 'green'} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-start">
        <section className={`lg:col-span-8 ${card}`}>
          <Head icon={PackageCheck} count={items.length}>Items to purchase</Head>
          <div className="border border-slate-200 rounded-lg overflow-auto">
            <table className="w-full"><thead><tr><th className={`${th} text-left`}>Material</th>{['Qty', 'Rate', 'Disc.', 'Tax %', 'Amount'].map((h) => <th key={h} className={`${th} text-right`}>{h}</th>)}<th className={`${th} text-left w-[110px]`}>Received</th></tr></thead>
              <tbody>{items.map((i, k) => { const m = ds.get('rawMaterials', i.materialId) || {}; const got = recvd(i.materialId); const pc = Math.min(100, i.qty ? (got / i.qty) * 100 : 0); return (
                <tr key={k} className="border-t border-slate-100 hover:bg-slate-50/70">
                  <td className={`${td} font-medium text-slate-800`}>{m.name || i.materialId}</td>
                  <td className={`${td} text-right tabular-nums`}>{num(i.qty, 2)} <span className="text-slate-400">{m.unit}</span></td>
                  <td className={`${td} text-right tabular-nums`}>{inr(i.rate)}</td>
                  <td className={`${td} text-right tabular-nums text-slate-500`}>{i.discount ? inr(i.discount) : '–'}</td>
                  <td className={`${td} text-right tabular-nums text-slate-500`}>{i.taxPct}%</td>
                  <td className={`${td} text-right tabular-nums font-semibold text-navy-800`}>{inr(lineAmount(i))}</td>
                  <td className={td}><div className="flex items-center gap-1.5"><div className="h-1.5 w-14 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full ${pc >= 100 ? 'bg-emerald-400' : 'bg-amber-300'}`} style={{ width: `${pc}%` }} /></div><span className="text-[10.5px] text-slate-500 tabular-nums">{num(got, 2)}</span></div></td>
                </tr>); })}</tbody>
              <tfoot><tr className="border-t border-slate-200 bg-slate-50/70"><td className={`${td} font-semibold text-slate-600`} colSpan={5}>Total</td><td className={`${td} text-right font-bold text-navy-800 tabular-nums`}>{inr(row.total ?? t.total)}</td><td /></tr></tfoot>
            </table>
          </div>
          {row.notes && <p className="mt-2 flex gap-1.5 text-[11.5px] text-slate-600 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5"><StickyNote size={12} className="text-slate-400 mt-0.5 shrink-0" /><span className="whitespace-pre-wrap">{row.notes}</span></p>}
        </section>

        <section className={`lg:col-span-4 ${card}`}>
          <Head icon={Truck}>Supplier & delivery</Head>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
            <Field label="Contact">{sup.contactPerson}</Field><Field label="Mobile">{sup.mobile && <span className="inline-flex items-center gap-1"><Phone size={10} />{sup.mobile}</span>}</Field>
            <Field label="GST">{sup.gst}</Field><Field label="Expected delivery">{row.expectedDate ? fmtDate(row.expectedDate) : ''}</Field>
            <Field label="Payment terms">{row.paymentTerms}</Field><Field label="PO date">{fmtDate(row.date)}</Field>
          </dl>
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <section className={card}>
          <Head icon={PackageCheck} count={grns.length}>Goods receipts</Head>
          {grns.length === 0 ? <p className="text-[11.5px] text-slate-400">No goods receipts yet.</p> : <div className="border border-slate-200 rounded-lg overflow-auto"><table className="w-full"><thead><tr>{['GRN', 'Material', 'Qty', 'Status'].map((h) => <th key={h} className={`${th} text-left`}>{h}</th>)}</tr></thead><tbody>{grns.map((g) => <tr key={g.id} className="border-t border-slate-100"><td className={`${td} font-mono text-[11.5px]`}>{g.id}</td><td className={td}>{(ds.get('rawMaterials', g.materialId || row.materialId) || {}).name}</td><td className={`${td} tabular-nums`}>{num(g.receivedQty, 2)}</td><td className={td}><Badge>{g.status}</Badge></td></tr>)}</tbody></table></div>}
        </section>
        <section className={card}>
          <Head icon={Wallet} count={pays.length}>Supplier payments</Head>
          {pays.length === 0 ? <p className="text-[11.5px] text-slate-400">No payments made yet.</p> : <div className="border border-slate-200 rounded-lg overflow-auto"><table className="w-full"><thead><tr>{['Payment', 'Date', 'Mode', 'Amount'].map((h, i) => <th key={h} className={`${th} ${i === 3 ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead><tbody>{pays.map((x) => <tr key={x.id} className="border-t border-slate-100"><td className={`${td} font-mono text-[11.5px]`}>{x.id}</td><td className={td}>{fmtDate(x.date)}</td><td className={td}>{x.mode || '–'}</td><td className={`${td} text-right tabular-nums font-semibold`}>{inr(x.amount)}</td></tr>)}</tbody></table></div>}
        </section>
      </div>

      <section className={`${card} !py-1.5`}>
        <button className="w-full flex items-center justify-between" onClick={() => setLog(!log)}><span className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500"><span className="w-5 h-5 rounded-md bg-primary-50 text-primary-600 grid place-items-center"><Clock size={12} /></span>Activity timeline <span className="text-slate-400 font-medium normal-case tracking-normal">({logs.length})</span></span><ChevronRight size={14} className={`text-slate-400 transition-transform ${log ? 'rotate-90' : ''}`} /></button>
        {log && (logs.length === 0 ? <p className="text-xs text-slate-400 mt-2">No activity recorded yet.</p> : <ol className="mt-2 space-y-1.5">{logs.map((l) => <li key={l.id} className="flex items-baseline justify-between gap-3 text-[11.5px]"><span className="text-slate-700"><b className="font-semibold">{l.action}</b> <span className="text-slate-500">{l.summary}</span> <span className="text-slate-400">by {l.user}</span></span><span className="text-[10.5px] text-slate-400 shrink-0">{fmtDateTime(l.ts)}</span></li>)}</ol>)}
      </section>
    </div>
  );
}
