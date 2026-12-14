import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function Drawer({ open, onClose, title, description, recordId, children, footer, width = 'sm:w-[540px]', actions, variant = 'drawer', maxW = 'max-w-5xl' }) {
  useEffect(() => { if (!open) return; const h = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [open, onClose]);
  const inner = (
    <>
            <div className="flex items-start gap-3 px-4 py-3 border-b border-slate-200 shrink-0">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><h2 className="text-[15px] font-semibold text-navy-800 truncate">{title}</h2>{recordId && <span className="text-[11px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">{recordId}</span>}</div>
                {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
              </div>
              {actions}
              <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3 bg-slate-50/60">{children}</div>
            {footer && <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/70 shrink-0 sm:rounded-bl-2xl">{footer}</div>}
    </>
  );
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="bd" className="fixed inset-0 bg-navy-900/30 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          {variant === 'modal' ? (
            <div key="md" className="fixed inset-0 z-50 grid place-items-center p-3 sm:p-6 pointer-events-none">
              <motion.div role="dialog" aria-modal="true" className={`pointer-events-auto w-full ${maxW} max-h-[92vh] bg-white rounded-2xl shadow-drawer flex flex-col overflow-hidden`} initial={{ opacity: 0, scale: 0.97, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: 10 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
                {inner}
              </motion.div>
            </div>
          ) : (
          <motion.aside key="dr" role="dialog" aria-modal="true" className={`fixed right-0 top-0 bottom-0 h-screen h-[100dvh] w-full ${width} bg-white z-50 shadow-drawer sm:rounded-l-2xl flex flex-col`} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'tween', duration: 0.22, ease: 'easeOut' }}>
            {inner}
          </motion.aside>)}
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
