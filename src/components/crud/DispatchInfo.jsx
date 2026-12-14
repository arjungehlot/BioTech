import { PackageCheck, Truck, Boxes, Hourglass, ClipboardList } from 'lucide-react';
import { orderService } from '../../services/orderService';
import { useDb } from '../../context/hooks';
import { num } from '../../lib/format';

const T = { slate: 'bg-slate-50 border-slate-200 text-slate-500', blue: 'bg-sky-50/70 border-sky-100 text-sky-600', green: 'bg-emerald-50/70 border-emerald-100 text-emerald-600', amber: 'bg-amber-50/70 border-amber-100 text-amber-600', violet: 'bg-violet-50/70 border-violet-100 text-violet-600' };
const Tile = ({ icon: Icon, label, value, tone = 'slate', strong }) => <div className={`rounded-lg border px-2 py-1 ${T[tone]}`}><p className="flex items-center gap-1 text-[10px] font-medium text-slate-500 leading-tight"><Icon size={11} className="shrink-0" />{label}</p><p className={`tabular-nums leading-tight mt-0.5 ${strong ? 'text-[16px] font-extrabold' : 'text-[14px] font-bold'} text-navy-800`}>{value}</p></div>;

export default function DispatchInfo({ values, existing }) {
  useDb();
  const i = values.orderId ? orderService.dispatchInfo(values.orderId, values.allocationId, existing && existing.id) : null;
  if (!i) return <p className="text-[11.5px] text-slate-400 px-1">Select a customer order to see ordered vs. remaining dispatch quantity.</p>;
  const typed = Number(values.qty) || 0; const over = typed > i.remaining || (values.allocationId && typed > i.allocRemaining);
  const pct = i.ordered ? Math.min(100, ((i.done + i.packed) / i.ordered) * 100) : 0; const pctDone = i.ordered ? Math.min(100, (i.done / i.ordered) * 100) : 0;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-[0_1px_2px_rgba(16,24,40,.03)]">
      <div className="flex items-center justify-between mb-1.5"><h3 className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-wider text-primary-700"><span className="w-1 h-3 rounded-full bg-primary-500" />Order dispatch status</h3>
        {over ? <span className="text-[10.5px] font-semibold text-red-600 bg-red-50 border border-red-100 rounded-full px-2 py-0.5">Quantity exceeds what is left</span> : i.remaining === 0 ? <span className="text-[10.5px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5">{i.packed > 0 ? 'All qty already packed' : 'Fully dispatched'}</span> : null}</div>
      <div className="grid grid-cols-5 gap-1">
        <Tile icon={ClipboardList} label="Ordered" value={num(i.ordered)} tone="blue" />
        <Tile icon={Boxes} label="Allocated" value={num(i.allocated)} />
        <Tile icon={Truck} label="Dispatched" value={num(i.done)} tone="green" />
        <Tile icon={PackageCheck} label="Packed" value={num(i.packed)} tone="violet" />
        <Tile icon={Hourglass} label="Remaining" value={num(i.remaining)} tone="amber" strong />
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-slate-100 overflow-hidden flex"><span className="h-full bg-emerald-400" style={{ width: `${pctDone}%` }} /><span className="h-full bg-violet-300" style={{ width: `${pct - pctDone}%` }} /></div>
      {values.allocationId && <p className="mt-1.5 text-[11px] text-slate-500">Selected allocation <b className="text-slate-700">{values.allocationId}</b>: {num(i.allocQty)} allocated · <b className="text-slate-700">{num(i.allocRemaining)}</b> left to dispatch from it.</p>}
    </div>
  );
}
