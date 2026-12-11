import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
// Searchable dropdown. options: [{value,label,sub?}]
export default function Combobox({ value, onChange, options, placeholder = 'Select…', disabled, invalid, clearable = true }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const ref = useRef(null);
  useEffect(() => { const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  const sel = options.find((o) => o.value === value);
  const filtered = useMemo(() => { const s = q.trim().toLowerCase(); return (s ? options.filter((o) => (o.label + ' ' + (o.sub || '') + ' ' + o.value).toLowerCase().includes(s)) : options).slice(0, 100); }, [q, options]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" disabled={disabled} onClick={() => setOpen((o) => !o)} className={`input flex items-center justify-between text-left ${invalid ? 'input-error' : ''}`}>
        <span className={`truncate ${sel ? '' : 'text-slate-400'}`}>{sel ? sel.label : placeholder}</span>
        <span className="flex items-center gap-1 shrink-0">{clearable && sel && !disabled && <X size={13} className="text-slate-400 hover:text-slate-700" onClick={(e) => { e.stopPropagation(); onChange(''); }} />}<ChevronDown size={14} className="text-slate-400" /></span>
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-full min-w-[220px] bg-white border border-slate-200 rounded-lg shadow-lift">
          <div className="flex items-center gap-1.5 px-2 border-b border-slate-100"><Search size={13} className="text-slate-400" /><input autoFocus className="w-full h-8 text-[13px] outline-none" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <ul className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 && <li className="px-3 py-2 text-xs text-slate-400">No matches</li>}
            {filtered.map((o) => (
              <li key={o.value}><button type="button" className="w-full text-left px-3 py-1.5 text-[13px] hover:bg-primary-50 flex items-center justify-between gap-2" onClick={() => { onChange(o.value); setOpen(false); setQ(''); }}>
                <span className="min-w-0"><span className="block truncate">{o.label}</span>{o.sub && <span className="block text-[11px] text-slate-400 truncate">{o.sub}</span>}</span>{o.value === value && <Check size={13} className="text-primary-600 shrink-0" />}
              </button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
