import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Sprout } from 'lucide-react';
import { NAV, SIDEBAR } from '../../config/navigation';
import { usePerm } from '../../context/hooks';
import { cn } from '../../lib/format';

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const loc = useLocation(); const can = usePerm();
  const activeSection = NAV.find((s) => s.children.some((c) => (c.path === '/' ? loc.pathname === '/' : loc.pathname === c.path || loc.pathname.startsWith(c.path + '/'))))?.key;
  const [open, setOpen] = useState({ [activeSection || 'overview']: true });
  useEffect(() => { if (activeSection) setOpen({ [activeSection]: true }); setMobileOpen(false); }, [loc.pathname]); // eslint-disable-line
  const [more, setMore] = useState({});
  const LIMIT = 4;
  const sections = NAV.filter((s) => SIDEBAR[s.key] && can(s.key, 'view')).map((s) => ({ ...s, children: s.children.filter((c) => SIDEBAR[s.key].includes(c.path)) })).filter((s) => s.children.length);
  const content = (
    <>
      <div className="h-14 flex items-center gap-2.5 px-3.5 border-b border-slate-100 shrink-0">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-400 to-primary-700 text-white flex items-center justify-center shadow-md shrink-0"><Sprout size={18} /></div>
        {!collapsed && <div className="leading-tight min-w-0"><p className="font-bold text-navy-800 text-[14px] truncate">Ruddhi Biotech</p><p className="text-[10.5px] text-slate-500 truncate">ERP · Tissue Culture</p></div>}
      </div>
      <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
        {sections.map((s) => {
          const Icon = s.icon; const isOpen = open[s.key] && !collapsed; const isActive = activeSection === s.key;
          return (
            <div key={s.key} className="relative group/sec">
              <button onClick={() => { if (collapsed) { setCollapsed(false); setOpen({ [s.key]: true }); } else setOpen((o) => ({ [s.key]: !o[s.key] })); }} className={cn('w-full flex items-center gap-2.5 rounded-lg px-2.5 h-8 text-[12.5px] font-medium transition-colors', isActive ? 'text-primary-700 bg-primary-50' : 'text-slate-600 hover:bg-slate-50')} aria-expanded={isOpen}>
                <Icon size={16} className="shrink-0" />
                {!collapsed && <><span className="flex-1 text-left truncate">{s.label}</span><ChevronDown size={13} className={cn('transition-transform text-slate-400', isOpen && 'rotate-180')} /></>}
              </button>
              {collapsed && <span className="pointer-events-none absolute left-full top-1 ml-2 z-50 whitespace-nowrap rounded-md bg-navy-800 text-white text-xs px-2 py-1 opacity-0 group-hover/sec:opacity-100 transition-opacity shadow-lift">{s.label}</span>}
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden ml-[18px] pl-2.5 border-l border-slate-200 my-0.5">
                    {(() => { const isAct = (c) => (c.path === '/' ? loc.pathname === '/' : loc.pathname === c.path || loc.pathname.startsWith(c.path + '/')); const all = more[s.key] || s.children.length <= LIMIT + 1; const list = all ? s.children : s.children.filter((c, i) => i < LIMIT || isAct(c)); const hidden = s.children.length - list.length; return <>{list.map((c) => (
                      <li key={c.path}><NavLink to={c.path} end={c.path === '/' || c.path === '/batches'} className={({ isActive: a }) => cn('block rounded-md px-2 py-[5px] text-[12px] truncate transition-colors', a ? 'bg-primary-600 text-white font-medium' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')}>{c.label}</NavLink></li>
                    ))}{(hidden > 0 || (more[s.key] && s.children.length > LIMIT + 1)) && <li><button onClick={() => setMore((m) => ({ ...m, [s.key]: !m[s.key] }))} className="w-full text-left rounded-md px-2 py-[4px] text-[11.5px] font-medium text-primary-600 hover:bg-primary-50">{more[s.key] ? 'Show less' : `+ ${hidden} more`}</button></li>}</>; })()}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </nav>
      {!collapsed && <div className="px-3 py-2 border-t border-slate-100 text-[10.5px] text-slate-400 leading-snug">Frontend demo · data stored in this browser · sample figures are not company records</div>}
    </>
  );
  return (
    <>
      <motion.aside animate={{ width: collapsed ? 60 : 248 }} transition={{ duration: 0.2 }} className="hidden lg:flex flex-col bg-white border-r border-slate-200 shrink-0 h-full overflow-visible">{content}</motion.aside>
      <AnimatePresence>
        {mobileOpen && (<>
          <motion.div className="fixed inset-0 bg-navy-900/40 z-40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
          <motion.aside className="fixed left-0 top-0 h-full w-[260px] bg-white z-50 flex flex-col lg:hidden" initial={{ x: -270 }} animate={{ x: 0 }} exit={{ x: -270 }}>{content}</motion.aside>
        </>)}
      </AnimatePresence>
    </>
  );
}
