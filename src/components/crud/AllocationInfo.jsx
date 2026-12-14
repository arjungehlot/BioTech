import { ClipboardList, Boxes, Hourglass, CheckCircle2, Lock, Sprout, AlertTriangle, UserRound } from 'lucide-react';
import { orderService } from '../../services/orderService';
import { dataService as ds } from '../../services/dataService';
import { batchService } from '../../services/batchService';
import { saleSummary } from '../../lib/sales';
import { useDb } from '../../context/hooks';
import { num } from '../../lib/format';

const T = { slate: 'bg-slate-50 border-slate-200', blue: 'bg-sky-50/70 border-sky-100', green: 'bg-emerald-50/70 border-emerald-100', amber: 'bg-amber-50/70 border-amber-100', violet: 'bg-violet-50/70 border-violet-100' };
const Tile = ({ icon: Icon, label, value, tone = 'slate', strong }) => <div className={`rounded-lg border px-2 py-1 ${T[tone]}`}><p className="flex items-center gap-1 text-[10px] font-medium text-slate-500 leading-tight"><Icon size={11} className="shrink-0" />{label}</p><p className={`tabular-nums leading-tight mt-0.5 text-navy-800 ${strong ? 'text-[16px] font-extrabold' : 'text-[14px] font-bold'}`}>{value}</p></div>;
const Box = ({ title, icon: Icon, children, sub }) => <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-[0_1px_2px_rgba(16,24,40,.03)]"><h3 className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-wider text-primary-700 mb-1.5"><span className="w-5 h-5 rounded-md bg-primary-50 text-primary-600 grid place-items-center"><Icon size={12} /></span>{title}{sub && <span className="normal-case tracking-normal font-medium text-slate-400 truncate">· {sub}</span>}</h3>{children}</div>;

export default function AllocationInfo({ values, existing, setValue }) {
  useDb();
  const exId = existing && existing.id; const i = orderService.allocInfo(values.orderId, values.batchId, exId);
  const cu = i.order ? ds.get('customers', i.order.customerId) || {} : null; const typed = Number(values.qty) || 0;
  const stocked = ds.list('productionBatches').map((b) => ({ id: b.id, sale: batchService.summary(b.id).saleable })).filter((b) => b.sale > 0 || b.id === values.batchId);
  const over = i.order && i.batch && (typed > i.remaining || typed > i.batch.saleable);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <Box title="Order" icon={ClipboardList} sub={i.order ? `${cu.name || ''}` : null}>
          {i.order ? <><p className="text-[11px] text-slate-500 mb-1.5 truncate"><UserRound size={10} className="inline -mt-0.5 mr-1" />{saleSummary(i.order)} · {i.order.status}</p>
            <div className="grid grid-cols-3 gap-1"><Tile icon={ClipboardList} label="Ordered" value={num(i.ordered)} tone="blue" /><Tile icon={CheckCircle2} label="Allocated" value={num(i.allocated)} tone="green" /><Tile icon={Hourglass} label="To allocate" value={num(i.remaining)} tone="amber" strong /></div></>
            : <p className="text-[11.5px] text-slate-400 py-3">Select a customer order to see its quantity.</p>}
        </Box>
        <Box title="Batch stock" icon={Sprout} sub={i.batch ? `${i.batch.variety || ''} · ${i.batch.stage}` : null}>
          {i.batch ? <div className="grid grid-cols-3 gap-1"><Tile icon={CheckCircle2} label="QC approved" value={num(i.batch.approved)} tone="blue" /><Tile icon={Lock} label="Reserved" value={num(Math.max(0, i.batch.reserved))} tone="violet" /><Tile icon={Boxes} label="Saleable" value={num(i.batch.saleable)} tone="green" strong /></div>
            : <p className="text-[11.5px] text-slate-400 py-3">Select a production batch to see its saleable stock.</p>}
        </Box>
      </div>
      {stocked.length > 0 && <div className="flex items-center flex-wrap gap-1.5 px-1"><span className="text-[10.5px] text-slate-400">Batches with stock:</span>{stocked.map((b) => <button type="button" key={b.id} onClick={() => setValue('batchId', b.id, { shouldDirty: true })} className={`text-[11px] rounded-full border px-2 py-0.5 transition ${values.batchId === b.id ? 'bg-primary-600 border-primary-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-primary-300 hover:text-primary-700'}`}>{b.id.replace('RB-G9-', '')} · {num(b.sale)}</button>)}</div>}
      {over && <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-red-600 bg-red-50 border border-red-100 rounded-lg px-2.5 py-1"><AlertTriangle size={13} />{typed > i.remaining ? `Only ${num(i.remaining)} left to allocate for this order.` : `Only ${num(i.batch.saleable)} saleable in this batch.`}</p>}
    </div>
  );
}
