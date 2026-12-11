import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
const TINTS = {
  green: ['from-emerald-50 to-white', 'bg-gradient-to-br from-emerald-400 to-emerald-600'], blue: ['from-sky-50 to-white', 'bg-gradient-to-br from-sky-400 to-blue-600'],
  mint: ['from-teal-50 to-white', 'bg-gradient-to-br from-teal-300 to-teal-600'], lavender: ['from-violet-50 to-white', 'bg-gradient-to-br from-violet-400 to-violet-600'],
  orange: ['from-orange-50 to-white', 'bg-gradient-to-br from-orange-300 to-orange-500'], navy: ['from-slate-100 to-white', 'bg-gradient-to-br from-slate-500 to-navy-800'],
};
export default function KpiCard({ icon: Icon, label, value, change, sub, tint = 'green', to, index = 0 }) {
  const [bg, ic] = TINTS[tint];
  const body = (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }} whileHover={{ y: -3 }} className={`group card bg-gradient-to-br ${bg} p-3 h-full cursor-pointer hover:shadow-lift transition-shadow`}>
      <div className="flex items-start justify-between">
        <div className="min-w-0"><p className="text-[11.5px] font-medium text-slate-500 truncate">{label}</p><p className="text-[22px] leading-7 font-bold text-navy-800 mt-1 tracking-tight">{value}</p></div>
        <motion.div whileHover={{ rotate: -8, scale: 1.1 }} className={`w-9 h-9 rounded-full ${ic} text-white flex items-center justify-center shadow-md ring-4 ring-white/70 shrink-0`}><Icon size={17} strokeWidth={2.2} /></motion.div>
      </div>
      <div className="flex items-center gap-1.5 mt-2 text-[11px] min-h-[16px]">
        {change != null && <span className={`inline-flex items-center font-semibold ${change >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{change >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{Math.abs(change)}%</span>}
        {change != null && <span className="text-slate-400">vs prev.</span>}
        {sub && <span className="text-slate-500 truncate">{sub}</span>}
      </div>
    </motion.div>
  );
  return to ? <Link to={to} className="block h-full">{body}</Link> : body;
}
