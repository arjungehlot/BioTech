import { useState } from 'react';
import { lineAmount } from '../../lib/po';
import { ChevronDown, Clock, ChevronRight } from 'lucide-react';
import { dataService as ds } from '../../services/dataService';
import { displayValue } from '../../lib/crud';
import Badge from '../ui/Badge';
import { fmtDateTime, fmtDate, inr, num, pct } from '../../lib/format';
import { useDb } from '../../context/hooks';

function Val({ f, v }) {
  const [open, setOpen] = useState(false);
  if (f.badge || (f.type === 'select' && /status|result|priority/i.test(f.name))) return v ? <Badge>{v}</Badge> : <span className="text-slate-400">–</span>;
  const s = displayValue(f, v);
  if (f.type === 'textarea' && String(s).length > 140) return <div><p className={`whitespace-pre-wrap ${open ? '' : 'line-clamp-3'}`}>{s}</p><button className="text-primary-600 text-[11px] font-medium mt-0.5 inline-flex items-center gap-0.5" onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Show more'}<ChevronDown size={11} className={open ? 'rotate-180' : ''} /></button></div>;
  return <span className="whitespace-pre-wrap break-words">{s}</span>;
}
const fmtCell = (c, r) => { const v = c.accessor ? c.accessor(r) : r[c.key]; if (c.render) return c.render(r); switch (c.type) { case 'money': return inr(v); case 'number': return num(v); case 'percent': return pct(v); case 'date': return fmtDate(v); case 'status': return v ? <Badge>{v}</Badge> : '–'; default: return v == null || v === '' ? '–' : String(v); } };

const SecHead = ({ children, count, right }) => <h3 className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-wider text-primary-700 mb-2"><span className="w-1 h-3 rounded-full bg-primary-500" />{children}{count != null && <span className="text-slate-400 font-medium normal-case tracking-normal">({count})</span>}{right}</h3>;
const initials = (t) => String(t || '?').replace(/^(dr|mr|mrs|ms)\.?\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export default function EntityDetail({ cfg, row }) {
  if (cfg.detailComponent) { const C = cfg.detailComponent; return <C cfg={cfg} row={row} />; }
  return <GenericDetail cfg={cfg} row={row} />;
}
function GenericDetail({ cfg, row }) {
  useDb();
  const [showLog, setShowLog] = useState(false);
  const fields = cfg.fields.filter((f) => !f.hideInDetail);
  const titleF = fields.find((f) => f.type !== 'textarea' && !f.badge && f.type !== 'select' && f.type !== 'date' && f.type !== 'number' && f.type !== 'money') || fields[0];
  const statusF = fields.find((f) => /^status$/i.test(f.name)) || fields.find((f) => f.badge);
  const subF = fields.filter((f) => f !== titleF && f !== statusF && (f.type === 'ref' || f.type === 'select' || f.type === 'text') && row[f.name]).slice(0, 2);
  const body = fields.filter((f) => f !== titleF && f !== statusF);
  const sections = []; let cur = 'Details'; body.forEach((f) => { const s = (cur = f.section || cur); let g = sections.find((x) => x[0] === s); if (!g) sections.push((g = [s, []])); g[1].push(f); });
  const logs = ds.list('auditLogs').filter((l) => l.entity === cfg.collection && l.recordId === row.id).sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 8);
  const titleVal = titleF ? displayValue(titleF, row[titleF.name]) : row.id;
  const grid = 'grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5';
  return (
    <div className="space-y-3 -mx-1">
      <div className="flex items-center gap-3 rounded-xl bg-gradient-to-br from-primary-50 to-white border border-primary-100 p-3">
        <div className="w-11 h-11 shrink-0 rounded-xl bg-primary-600 text-white grid place-items-center text-sm font-semibold shadow-sm">{initials(titleVal)}</div>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-navy-800 truncate">{titleVal}</p>
          <p className="text-[11.5px] text-slate-500 truncate">{subF.map((f) => displayValue(f, row[f.name])).join(' · ') || row.id}</p>
        </div>
        {statusF && row[statusF.name] && <Badge>{row[statusF.name]}</Badge>}
      </div>
      {cfg.detailSummary && <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{cfg.detailSummary(row).map((s) => <div key={s.label} className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5"><p className="text-[10px] text-slate-500 uppercase tracking-wide">{s.label}</p><p className="text-[13px] font-semibold text-navy-800">{s.value}</p></div>)}</div>}
      {sections.map(([name, fs]) => (
        <section key={name} className="rounded-xl border border-slate-200 bg-white p-3">
          <SecHead>{name}</SecHead>
          <dl className={grid}>{fs.map((f) => <div key={f.name} className={`min-w-0 ${f.full || f.type === 'textarea' ? 'col-span-2 sm:col-span-3' : ''}`}><dt className="text-[10.5px] text-slate-400 leading-tight">{f.label}</dt><dd className="text-[12.5px] font-medium text-slate-800 mt-0.5 break-words"><Val f={f} v={row[f.name]} /></dd></div>)}</dl>
        </section>
      ))}
      {cfg.lineItems && (() => { const its = cfg.lineItems.fromLegacy(row); const mt = (id) => ds.get('rawMaterials', id) || {}; return (
        <section className="rounded-xl border border-slate-200 bg-white p-3">
          <SecHead count={its.length}>{cfg.lineItems.title || 'Items'}</SecHead>
          <div className="border border-slate-200 rounded-lg overflow-auto"><table className="w-full text-[11.5px]"><thead><tr>{['Material', 'Qty', 'Rate', 'Disc.', 'Tax %', 'Amount'].map((h, i) => <th key={h} className={`px-2 py-1 bg-slate-50 text-[10px] uppercase text-slate-500 font-semibold ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
            <tbody>{its.map((i, k) => <tr key={k} className="border-t border-slate-100"><td className="px-2 py-1 font-medium text-slate-800">{mt(i.materialId).name || i.materialId}</td><td className="px-2 py-1 text-right tabular-nums">{i.qty} {mt(i.materialId).unit}</td><td className="px-2 py-1 text-right tabular-nums">{inr(i.rate)}</td><td className="px-2 py-1 text-right tabular-nums">{i.discount ? inr(i.discount) : '–'}</td><td className="px-2 py-1 text-right tabular-nums">{i.taxPct}%</td><td className="px-2 py-1 text-right font-semibold tabular-nums">{inr(lineAmount(i))}</td></tr>)}</tbody></table></div>
        </section>); })()}
      {cfg.derived && cfg.derived.length > 0 && (<section className="rounded-xl border border-primary-100 bg-primary-50/40 p-3"><SecHead>Calculated</SecHead><dl className={grid}>{cfg.derived.map((c) => <div key={c.key}><dt className="text-[10.5px] text-slate-500 leading-tight">{c.label}</dt><dd className="text-[12.5px] font-semibold text-navy-800 mt-0.5">{fmtCell(c, row)}</dd></div>)}</dl></section>)}
      {(cfg.related || []).map((rel) => {
        const items = ds.list(rel.collection).filter((x) => rel.match(row, x)).slice(0, 25);
        return (
          <section key={rel.title} className="rounded-xl border border-slate-200 bg-white p-3">
            <SecHead count={items.length}>{rel.title}</SecHead>
            {items.length === 0 ? <p className="text-xs text-slate-400">No related records.</p> : (
              <div className="border border-slate-200 rounded-lg overflow-auto max-h-56"><table className="w-full text-[11.5px]"><thead className="sticky top-0"><tr>{rel.cols.map((c) => <th key={c.key} className="px-2 py-1 text-left bg-slate-50 text-[10px] uppercase text-slate-500 font-semibold whitespace-nowrap">{c.label}</th>)}</tr></thead>
                <tbody>{items.map((it) => <tr key={it.id} className="border-t border-slate-100 hover:bg-slate-50/70">{rel.cols.map((c) => <td key={c.key} className="px-2 py-1 whitespace-nowrap">{fmtCell(c, c.map ? c.map(it) : it)}</td>)}</tr>)}</tbody></table></div>
            )}
          </section>
        );
      })}
      <section className="rounded-xl border border-slate-200 bg-white p-3">
        <button className="w-full flex items-center text-left" onClick={() => setShowLog(!showLog)}>
          <SecHead count={logs.length} right={null}>Activity timeline</SecHead>
          <ChevronRight size={14} className={`ml-auto -mt-2 text-slate-400 transition-transform ${showLog ? 'rotate-90' : ''}`} />
        </button>
        {showLog && (logs.length === 0 ? <p className="text-xs text-slate-400">No activity recorded yet.</p> : (
          <ol className="relative border-l border-slate-200 ml-1.5 space-y-2.5">{logs.map((l) => <li key={l.id} className="ml-4"><span className="absolute -left-[5px] w-2.5 h-2.5 rounded-full bg-primary-500 ring-2 ring-white" /><p className="text-xs font-medium text-slate-700">{l.action} <span className="text-slate-400 font-normal">by {l.user}</span></p><p className="text-[11px] text-slate-500">{l.summary}</p><p className="text-[10.5px] text-slate-400 inline-flex items-center gap-1"><Clock size={10} />{fmtDateTime(l.ts)}</p></li>)}</ol>
        ))}
      </section>
    </div>
  );
}
