import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, UserRound, Users } from 'lucide-react';
import { format } from 'date-fns';
import { FLAT, QUICK_CREATE, SEARCH_INDEX } from '../../config/navigation';
import { dataService as ds } from '../../services/dataService';
import { notificationService } from '../../services/notificationService';
import { authService } from '../../services/authService';
import { useDb, useUser } from '../../context/hooks';
import { cn } from '../../lib/format';

function useOutside(cb) { const ref = useRef(null); useEffect(() => { const h = (e) => { if (ref.current && !ref.current.contains(e.target)) cb(); }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, [cb]); return ref; }
const Pop = ({ children, className }) => <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className={cn('absolute z-40 mt-2 bg-white border border-slate-200 rounded-xl shadow-lift', className)}>{children}</motion.div>;

export default function Header({ collapsed, setCollapsed, setMobileOpen }) {
  const loc = useLocation(); const nav = useNavigate(); const version = useDb(); const user = useUser();
  const [q, setQ] = useState(''); const [panel, setPanel] = useState(null);
  const close = () => setPanel(null); const bellRef = useOutside(() => panel === 'bell' && close()); const qcRef = useOutside(() => panel === 'qc' && close()); const profRef = useOutside(() => panel === 'prof' && close()); const searchRef = useOutside(() => setQ(''));
  const route = FLAT.filter((c) => (c.path === '/' ? loc.pathname === '/' : loc.pathname === c.path || loc.pathname.startsWith(c.path + '/'))).sort((a, b) => b.path.length - a.path.length)[0];
  const crumbs = loc.pathname.startsWith('/batches/') && loc.pathname !== '/batches/trace' && loc.pathname !== '/batches/reconciliation' && loc.pathname !== '/batches/register' ? ['Batch Management', 'Batch Register', decodeURIComponent(loc.pathname.split('/')[2])] : route ? [route.section, route.label] : ['Page'];
  const notes = useMemo(() => notificationService.build(), [version]); const unread = notes.filter((n) => !n.read).length;
  const results = useMemo(() => { const s = q.trim().toLowerCase(); if (s.length < 2) return []; return SEARCH_INDEX.flatMap(([coll, hay, label, path, kind]) => ds.list(coll).filter((r) => hay(r).toLowerCase().includes(s)).slice(0, 4).map((r) => ({ id: r.id, label: label(r), path, kind }))).slice(0, 12); }, [q, version]);
  const users = ds.list('users');
  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center gap-3 px-3 sm:px-4 shrink-0 z-30 no-print">
      <button className="icon-btn lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={18} /></button>
      <button className="icon-btn hidden lg:inline-flex" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle sidebar">{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
      <nav className="hidden md:flex items-center gap-1 text-xs text-slate-500 min-w-0" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-primary-700">Home</Link>{crumbs.map((c, i) => <span key={i} className="flex items-center gap-1 min-w-0"><ChevronRight size={12} className="text-slate-300" /><span className={cn('truncate', i === crumbs.length - 1 && 'text-slate-800 font-medium')}>{c}</span></span>)}
      </nav>
      <div className="flex-1" />
      <div className="relative w-full max-w-xs hidden sm:block" ref={searchRef}>
        <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" /><input className="input pl-8 !bg-slate-50" placeholder="Search batches, orders, farmers…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Global search" />
        {q.trim().length >= 2 && (<div className="absolute z-40 mt-2 w-full bg-white border border-slate-200 rounded-xl shadow-lift max-h-80 overflow-y-auto py-1">
          {results.length === 0 ? <p className="px-3 py-3 text-xs text-slate-500">No results for “{q}”</p> : results.map((r) => <button key={r.kind + r.id} className="w-full text-left px-3 py-1.5 hover:bg-primary-50 flex items-center justify-between gap-2" onClick={() => { nav(`${r.path}?view=${encodeURIComponent(r.id)}`); setQ(''); }}><span className="text-[13px] truncate">{r.label}</span><span className="text-[10px] uppercase tracking-wide text-slate-400 shrink-0">{r.kind}</span></button>)}
        </div>)}
      </div>
      <div className="relative" ref={qcRef}>
        <button className="btn-primary" onClick={() => setPanel(panel === 'qc' ? null : 'qc')}><Plus size={14} /><span className="hidden sm:inline">Quick Create</span></button>
        <AnimatePresence>{panel === 'qc' && <Pop className="right-0 w-56 py-1">{QUICK_CREATE.map(([l, p]) => <button key={l} className="w-full text-left px-3 py-1.5 text-[13px] hover:bg-primary-50" onClick={() => { nav(`${p}?new=1`); close(); }}>{l}</button>)}</Pop>}</AnimatePresence>
      </div>
      <div className="hidden 2xl:block text-xs text-slate-500 border-l border-slate-200 pl-3">{format(new Date(), 'EEE, dd MMM yyyy')}</div>
      <div className="relative" ref={bellRef}>
        <button className="icon-btn !w-8 !h-8 relative" onClick={() => setPanel(panel === 'bell' ? null : 'bell')} aria-label="Notifications"><Bell size={17} />{unread > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{unread > 99 ? '99+' : unread}</span>}</button>
        <AnimatePresence>{panel === 'bell' && <Pop className="right-0 w-80">
          <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between"><span className="text-sm font-semibold text-navy-800">Notifications</span><button className="text-[11px] text-primary-600 font-medium" onClick={() => notificationService.markRead(notes.map((n) => n.id))}>Mark all read</button></div>
          <div className="max-h-80 overflow-y-auto">{notes.slice(0, 8).map((n) => <Link key={n.id} to={n.link} onClick={close} className={cn('block px-3 py-2 border-b border-slate-50 hover:bg-slate-50', !n.read && 'bg-primary-50/40')}><div className="flex items-center gap-1.5"><span className={cn('w-1.5 h-1.5 rounded-full', n.priority === 'High' ? 'bg-red-500' : 'bg-amber-400')} /><span className="text-[10px] uppercase tracking-wide text-slate-400">{n.type}</span></div><p className="text-[12.5px] text-slate-800 leading-snug">{n.title}</p><p className="text-[11px] text-slate-500">{n.detail}</p></Link>)}{notes.length === 0 && <p className="px-3 py-6 text-center text-xs text-slate-400">You're all caught up.</p>}</div>
          <Link to="/notifications" onClick={close} className="block text-center text-xs font-medium text-primary-700 py-2 hover:bg-slate-50 rounded-b-xl">View all ({notes.length})</Link>
        </Pop>}</AnimatePresence>
      </div>
      <div className="relative" ref={profRef}>
        <button className="flex items-center gap-2 pl-1" onClick={() => setPanel(panel === 'prof' ? null : 'prof')}>
          <span className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-navy-700 text-white text-xs font-bold flex items-center justify-center">{(user.name || '?').split(' ').map((p) => p[0]).slice(0, 2).join('')}</span>
          <span className="hidden md:block text-left leading-tight whitespace-nowrap"><span className="block text-[12.5px] font-semibold text-slate-800">{user.name}</span><span className="block text-[10.5px] text-slate-500">{(authService.role() || {}).name}</span></span>
        </button>
        <AnimatePresence>{panel === 'prof' && <Pop className="right-0 w-64">
          <div className="px-3 py-2.5 border-b border-slate-100"><p className="text-sm font-semibold text-navy-800">{user.name}</p><p className="text-[11px] text-slate-500">{user.email}</p></div>
          <p className="px-3 pt-2 text-[10px] uppercase tracking-wide text-slate-400 flex items-center gap-1"><Users size={11} />Switch role (demo)</p>
          <div className="max-h-52 overflow-y-auto py-1">{users.map((u) => <button key={u.id} className={cn('w-full text-left px-3 py-1.5 text-[12.5px] hover:bg-primary-50 flex justify-between', u.id === user.id && 'bg-primary-50 font-medium')} onClick={() => { authService.setCurrentUser(u.id); close(); }}><span className="truncate">{(ds.get('roles', u.roleId) || {}).name}</span><span className="text-slate-400 text-[11px] truncate ml-2">{u.name.split(' ')[0]}</span></button>)}</div>
          <div className="border-t border-slate-100 py-1"><Link to="/settings/preferences" onClick={close} className="flex items-center gap-2 px-3 py-1.5 text-[13px] hover:bg-slate-50"><Settings size={14} />Theme & preferences</Link><Link to="/settings/company" onClick={close} className="flex items-center gap-2 px-3 py-1.5 text-[13px] hover:bg-slate-50"><UserRound size={14} />Company settings</Link></div>
        </Pop>}</AnimatePresence>
      </div>
    </header>
  );
}
