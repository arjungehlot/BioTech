import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';
// Searchable dropdown. options: [{value,label,sub?}]. The menu is portalled to <body> so it is never clipped
// by scrolling/overflow-hidden parents (tables, modals, drawers).
export default function Combobox({ value, onChange, options, placeholder = 'Select…', disabled, invalid, clearable = true, compact }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const ref = useRef(null); const menuRef = useRef(null); const [pos, setPos] = useState(null);
  const place = () => {
    if (!ref.current) return; const r = ref.current.getBoundingClientRect(); const need = 300; const below = window.innerHeight - r.bottom; const up = below < need && r.top > below;
    setPos({ left: Math.max(8, Math.min(r.left, window.innerWidth - 248)), width: Math.max(r.width, 240), ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }), maxH: Math.max(140, Math.min(260, (up ? r.top : below) - 70)) });
  };
  useLayoutEffect(() => { if (open) place(); }, [open]); // eslint-disable-line
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if ((ref.current && ref.current.contains(e.target)) || (menuRef.current && menuRef.current.contains(e.target))) return; setOpen(false); };
    const move = (e) => { if (menuRef.current && menuRef.current.contains(e.target)) return; place(); };
    document.addEventListener('mousedown', down); window.addEventListener('resize', place); window.addEventListener('scroll', move, true);
    return () => { document.removeEventListener('mousedown', down); window.removeEventListener('resize', place); window.removeEventListener('scroll', move, true); };
  }, [open]); // eslint-disable-line
  const sel = options.find((o) => o.value === value);
  const filtered = useMemo(() => { const s = q.trim().toLowerCase(); return (s ? options.filter((o) => (o.label + ' ' + (o.sub || '') + ' ' + o.value).toLowerCase().includes(s)) : options).slice(0, 100); }, [q, options]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" disabled={disabled} onClick={() => setOpen((o) => !o)} className={`input flex items-center justify-between text-left ${compact ? '!h-7 !text-[12.5px] !px-2' : ''} ${invalid ? 'input-error' : ''}`}>
        <span className={`truncate ${sel ? '' : 'text-slate-400'}`}>{sel ? sel.label : placeholder}</span>
        <span className="flex items-center gap-1 shrink-0">{clearable && sel && !disabled && <X size={13} className="text-slate-400 hover:text-slate-700" onClick={(e) => { e.stopPropagation(); onChange(''); }} />}<ChevronDown size={14} className="text-slate-400" /></span>
      </button>
      {open && pos && createPortal(
        <div ref={menuRef} style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }} className="z-[80] bg-white border border-slate-200 rounded-lg shadow-lift">
          <div className="flex items-center gap-1.5 px-2 border-b border-slate-100"><Search size={13} className="text-slate-400" /><input autoFocus className="w-full h-8 text-[13px] outline-none" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <ul className="overflow-y-auto py-1" style={{ maxHeight: pos.maxH }}>
            {filtered.length === 0 && <li className="px-3 py-2 text-xs text-slate-400">No matches</li>}
            {filtered.map((o) => (
              <li key={o.value}><button type="button" className="w-full text-left px-3 py-1.5 text-[13px] hover:bg-primary-50 flex items-center justify-between gap-2" onClick={() => { onChange(o.value); setOpen(false); setQ(''); }}>
                <span className="min-w-0"><span className="block truncate">{o.label}</span>{o.sub && <span className="block text-[11px] text-slate-400 truncate">{o.sub}</span>}</span>{o.value === value && <Check size={13} className="text-primary-600 shrink-0" />}
              </button></li>
            ))}
          </ul>
        </div>, document.body)}
    </div>
  );
}
