import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function Drawer({ open, onClose, title, description, recordId, children, footer, width = 'sm:w-[540px]', actions }) {
  useEffect(() => { if (!open) return; const h = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="bd" className="fixed inset-0 bg-navy-900/30 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside key="dr" role="dialog" aria-modal="true" className={`fixed right-0 top-0 h-full w-full ${width} bg-white z-50 shadow-drawer sm:rounded-l-2xl flex flex-col`} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'tween', duration: 0.22, ease: 'easeOut' }}>
            <div className="flex items-start gap-3 px-4 py-3 border-b border-slate-200 shrink-0">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><h2 className="text-[15px] font-semibold text-navy-800 truncate">{title}</h2>{recordId && <span className="text-[11px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">{recordId}</span>}</div>
                {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
              </div>
              {actions}
              <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3 bg-slate-50/60">{children}</div>
            {footer && <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/70 shrink-0 sm:rounded-bl-2xl">{footer}</div>}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
