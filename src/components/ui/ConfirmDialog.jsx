import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger, onConfirm, onCancel }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] bg-navy-900/40 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="card w-full max-w-sm p-5" initial={{ scale: 0.95, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}>
            <div className="flex gap-3">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${danger ? 'bg-red-50 text-red-600' : 'bg-primary-50 text-primary-600'}`}><AlertTriangle size={18} /></div>
              <div><h3 className="font-semibold text-navy-800 text-sm">{title}</h3><p className="text-xs text-slate-600 mt-1 leading-relaxed">{message}</p></div>
            </div>
            <div className="flex justify-end gap-2 mt-5"><button className="btn-outline" onClick={onCancel}>Cancel</button><button className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm}>{confirmLabel}</button></div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
