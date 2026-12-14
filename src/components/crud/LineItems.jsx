import { Plus, Trash2, PackageSearch } from 'lucide-react';
import Combobox from '../ui/Combobox';
import { dataService as ds } from '../../services/dataService';
import { inr, num } from '../../lib/format';
import { lineAmount, poTotals } from '../../lib/po';

const inp = 'w-full h-7 rounded-md border border-slate-200 bg-white px-2 text-[12.5px] text-right tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400';

export default function LineItems({ cfg, items, setItems, error }) {
  const li = cfg.lineItems; const coll = li.refCollection || 'rawMaterials'; const key = li.refKey || 'materialId'; const noun = li.refLabel || 'Material';
  const mats = ds.list(coll).filter((m) => m.status !== 'Inactive');
  const used = new Set(items.map((i) => i[key]));
  const set = (idx, patch) => setItems(items.map((it, k) => (k === idx ? { ...it, ...patch } : it)));
  const pick = (idx, id) => { const m = ds.get(coll, id) || {}; set(idx, { [key]: id, rate: items[idx].rate === '' || items[idx].rate == null ? (m.price ?? '') : items[idx].rate }); };
  const t = poTotals(items);
  return (
    <section className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,.03)]">
      <div className="flex items-center justify-between px-3 py-1.5 bg-gradient-to-r from-primary-50 to-white border-b border-slate-100">
        <h3 className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-wider text-primary-700"><span className="w-1 h-3 rounded-full bg-primary-500" />{li.title || 'Items'} <span className="normal-case tracking-normal text-slate-400 font-medium">({items.length})</span></h3>
        <button type="button" className="inline-flex items-center gap-1 h-6 px-2.5 rounded-md bg-primary-600 hover:bg-primary-700 text-white text-[11.5px] font-medium" onClick={() => setItems([...items, li.blank()])}><Plus size={13} />{li.addLabel || 'Add item'}</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead><tr className="text-[10px] uppercase tracking-wide text-slate-500 bg-slate-50/70">
            <th className="px-2 py-1 w-7 text-left">#</th><th className="px-2 py-1 text-left">{noun} <span className="text-red-500">*</span></th><th className="px-2 py-1 w-12 text-left">Unit</th>
            <th className="px-2 py-1 w-[84px] text-right">Qty <span className="text-red-500">*</span></th><th className="px-2 py-1 w-[100px] text-right">Rate (₹) <span className="text-red-500">*</span></th><th className="px-2 py-1 w-[92px] text-right">Disc. (₹)</th><th className="px-2 py-1 w-[68px] text-right">Tax %</th><th className="px-2 py-1 w-[104px] text-right">Amount</th><th className="w-8" />
          </tr></thead>
          <tbody>
            {items.map((it, idx) => { const m = ds.get(coll, it[key]) || {}; return (
              <tr key={idx} className="border-t border-slate-100 align-middle">
                <td className="px-2 py-[3px] text-[11px] text-slate-400">{idx + 1}</td>
                <td className="px-2 py-[3px] min-w-[220px]"><Combobox compact value={it[key] || ''} onChange={(v) => pick(idx, v)} placeholder={`Select ${noun.toLowerCase()}`} clearable={false} options={mats.filter((x) => x.id === it[key] || !used.has(x.id)).map((x) => (li.option ? li.option(x) : { value: x.id, label: `${x.name} (${x.unit})`, sub: `Stock ${num(x.currentStock, 2)} · min ${x.minStock}` }))} /></td>
                <td className="px-2 py-[3px] text-[12px] text-slate-500">{m.unit || '–'}</td>
                <td className="px-2 py-[3px]"><input className={inp} type="number" min="0" step="any" value={it.qty ?? ''} onChange={(e) => set(idx, { qty: e.target.value })} placeholder="0" /></td>
                <td className="px-2 py-[3px]"><input className={inp} type="number" min="0" step="any" value={it.rate ?? ''} onChange={(e) => set(idx, { rate: e.target.value })} placeholder="0.00" /></td>
                <td className="px-2 py-[3px]"><input className={inp} type="number" min="0" step="any" value={it.discount ?? ''} onChange={(e) => set(idx, { discount: e.target.value })} placeholder="0" /></td>
                <td className="px-2 py-[3px]"><input className={inp} type="number" min="0" max="100" step="any" value={it.taxPct ?? ''} onChange={(e) => set(idx, { taxPct: e.target.value })} /></td>
                <td className="px-2 py-[3px] text-right text-[12.5px] font-semibold tabular-nums text-navy-800">{inr(lineAmount({ ...it, qty: Number(it.qty), rate: Number(it.rate) }))}</td>
                <td className="px-1 py-[3px]"><button type="button" disabled={items.length === 1} onClick={() => setItems(items.filter((_, k) => k !== idx))} className="w-6 h-6 grid place-items-center rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400" title="Remove item"><Trash2 size={14} /></button></td>
              </tr>); })}
          </tbody>
        </table>
        {items.length === 0 && <div className="py-6 text-center text-xs text-slate-400"><PackageSearch className="mx-auto mb-1" size={18} />No items yet</div>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-t border-slate-100 bg-slate-50/60">
        <p className="text-[11px] text-red-600 min-h-[14px]">{error}</p>
        <dl className="flex items-center gap-4 text-[11.5px]">
          <div className="text-right"><dt className="text-slate-400">Subtotal</dt><dd className="font-semibold tabular-nums text-slate-700">{inr(t.sub)}</dd></div>
          <div className="text-right"><dt className="text-slate-400">Discount</dt><dd className="font-semibold tabular-nums text-slate-700">− {inr(t.discount)}</dd></div>
          <div className="text-right"><dt className="text-slate-400">Tax</dt><dd className="font-semibold tabular-nums text-slate-700">{inr(t.tax)}</dd></div>
          <div className="text-right rounded-lg bg-primary-600 text-white px-3 py-0.5"><dt className="text-white/75 text-[9.5px] uppercase tracking-wide leading-tight">Grand total</dt><dd className="font-bold text-[14px] leading-tight tabular-nums">{inr(t.total)}</dd></div>
        </dl>
      </div>
    </section>
  );
}
