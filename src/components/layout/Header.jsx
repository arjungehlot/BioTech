import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Bell, BellRing, CalendarClock, CheckCheck, ChevronRight, ClipboardCheck, FileWarning, FlaskConical, IndianRupee, MessageSquareWarning, PackageMinus, ShoppingBag, Truck, Wrench, Leaf, Menu, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, UserRound, Users } from 'lucide-react';
import { format } from 'date-fns';
import { FLAT, QUICK_CREATE, SEARCH_INDEX } from '../../config/navigation';
import { dataService as ds } from '../../services/dataService';
import { notificationService } from '../../services/notificationService';
import { authService } from '../../services/authService';
import { useDb, useUser } from '../../context/hooks';
import { cn } from '../../lib/format';

function useOutside(cb) { const ref = useRef(null); useEffect(() => { const h = (e) => { if (ref.current && !ref.current.contains(e.target)) cb(); }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, [cb]); return ref; }
const NOTE_ICON = { 'Low Stock': PackageMinus, 'Production Delays': FlaskConical, 'Outstanding Payments': IndianRupee, 'Pending QC': ClipboardCheck, 'Pending Orders': ShoppingBag, 'Pending Dispatches': Truck, 'Expiring Materials': CalendarClock, 'Document Expiry': FileWarning, 'Equipment Calibration Due': Wrench, 'Farmer Complaints': MessageSquareWarning, 'Hardening Activities Due': Leaf };
function NotifPanel({ notes, unread, close }) {
  const [tab, setTab] = useState('all');
  const list = notes.filter((n) => (tab === 'unread' ? !n.read : tab === 'high' ? n.priority === 'High' : true));
  const high = notes.filter((n) => n.priority === 'High').length;
  const tabs = [['all', 'All', notes.length], ['unread', 'Unread', unread], ['high', 'High priority', high]];
  return (
    <>
      <div className="px-4 pt-3 pb-2 bg-gradient-to-br from-primary-50 via-white to-white border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><span className="w-7 h-7 rounded-lg bg-primary-600 text-white grid place-items-center"><BellRing size={14} /></span><div className="leading-tight"><p className="text-[14px] font-semibold text-navy-800">Notifications</p><p className="text-[11px] text-slate-500">{unread} unread · {high} need attention</p></div></div>
          <button className="inline-flex items-center gap-1 text-[11px] font-medium text-primary-700 hover:bg-primary-50 rounded-md px-1.5 py-1" onClick={() => notificationService.markRead(notes.map((n) => n.id))}><CheckCheck size={13} />Mark all read</button>
        </div>
        <div className="flex gap-1.5 mt-2.5">{tabs.map(([k, l, c]) => <button key={k} onClick={() => setTab(k)} className={cn('px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors', tab === k ? 'bg-primary-600 border-primary-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50')}>{l} <span className={tab === k ? 'text-white/80' : 'text-slate-400'}>{c}</span></button>)}</div>
      </div>
      <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
        {list.slice(0, 12).map((n) => {
          const Icon = NOTE_ICON[n.type] || AlertTriangle; const hi = n.priority === 'High';
          return (
            <Link key={n.id} to={n.link} onClick={close} className={cn('flex gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors', !n.read && 'bg-primary-50/30')}>
              <span className={cn('w-8 h-8 shrink-0 rounded-lg grid place-items-center', hi ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600')}><Icon size={15} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5"><span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 truncate">{n.type}</span>{hi && <span className="text-[9px] font-bold uppercase bg-red-100 text-red-600 rounded px-1">High</span>}{!n.read && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-500 shrink-0" />}</div>
                <p className="text-[12.5px] font-medium text-slate-800 leading-snug line-clamp-2">{n.title}</p>
                <p className="text-[11px] text-slate-500 truncate">{n.detail}</p>
              </div>
            </Link>
          );
        })}
        {list.length === 0 && <div className="px-4 py-10 text-center"><span className="mx-auto mb-2 w-10 h-10 rounded-full bg-primary-50 text-primary-600 grid place-items-center"><CheckCheck size={18} /></span><p className="text-[13px] font-medium text-slate-700">You're all caught up</p><p className="text-[11px] text-slate-400">Nothing here right now.</p></div>}
      </div>
      <Link to="/notifications" onClick={close} className="flex items-center justify-center gap-1 text-[12px] font-medium text-primary-700 py-2.5 border-t border-slate-100 bg-slate-50/70 hover:bg-primary-50">View all notifications ({notes.length}) <ChevronRight size={13} /></Link>
    </>
  );
}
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
        <AnimatePresence>{panel === 'bell' && <Pop className="right-[-52px] sm:right-0 w-[360px] max-w-[calc(100vw-16px)] overflow-hidden"><NotifPanel notes={notes} unread={unread} close={close} /></Pop>}</AnimatePresence>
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
