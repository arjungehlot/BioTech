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
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.02 }} className={`group card bg-gradient-to-br ${bg} px-2.5 py-2 h-full cursor-pointer hover:shadow-lift hover:border-primary-200 transition`}>
      <div className="flex items-center gap-2">
        <div className={`w-7 h-7 rounded-lg ${ic} text-white flex items-center justify-center shadow-sm shrink-0`}><Icon size={14} strokeWidth={2.2} /></div>
        <p className="text-[11px] font-medium text-slate-500 leading-tight line-clamp-2">{label}</p>
      </div>
      <p className="text-[19px] leading-6 font-bold text-navy-800 mt-1 tracking-tight">{value}</p>
      <div className="flex items-center gap-1 text-[10.5px] min-h-[14px] whitespace-nowrap overflow-hidden">
        {change != null && <span className={`inline-flex items-center font-semibold shrink-0 ${change >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{change >= 0 ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}{Math.abs(change)}%</span>}
        {sub && <span className="text-slate-500 truncate">{sub}</span>}
      </div>
    </motion.div>
  );
  return to ? <Link to={to} className="block h-full">{body}</Link> : body;
}
