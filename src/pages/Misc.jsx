import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, Banknote, Calculator, Landmark, PiggyBank, ReceiptText, TrendingDown, TrendingUp, Wallet, Users2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import EntityPage from '../components/crud/EntityPage';
import PageHeader from '../components/layout/PageHeader';
import KpiCard from '../components/ui/KpiCard';
import { dataService as ds } from '../services/dataService';
import { financeService } from '../services/financeService';
import { reportService } from '../services/reportService';
import { useDb } from '../context/hooks';
import { compact, inr } from '../lib/format';

export function Payroll() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const generate = () => {
    if (!/^\d{4}-\d{2}$/.test(month)) return toast.error('Choose a month');
    let n = 0, skip = 0; ds.list('employees').filter((e) => e.status !== 'Resigned').forEach((e) => {
      const st = ds.list('salaryStructures').find((s) => s.employeeId === e.id); if (!st) { skip++; return; }
      if (ds.list('payroll').some((p) => p.employeeId === e.id && p.month === month)) { skip++; return; }
      const ded = (st.pf || 0) + (st.pt || 0); const allow = (st.hra || 0) + (st.allowances || 0); ds.create('payroll', { employeeId: e.id, month, basic: st.basic, allowances: allow, deductions: ded, net: st.basic + allow - ded, status: 'Draft', paidDate: '' }, { silent: true }); n++;
    });
    ds.audit('Created', 'payroll', month, `Generated ${n} payroll entries for ${month}`); toast.success(`${n} payroll entries generated${skip ? `, ${skip} skipped (existing / no structure)` : ''}`);
  };
  return <EntityPage entity="payroll" title="Payroll" extraToolbar={<div className="flex items-center gap-1.5"><input type="month" className="input !w-36" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Payroll month" /><button className="btn-outline" onClick={generate}><Calculator size={13} />Generate Payroll</button></div>} />;
}

export function FinancialSummary() {
  const v = useDb(); const s = useMemo(() => financeService.summary(), [v]); // eslint-disable-line
  const d = useMemo(() => reportService.dashboard({ from: '2026-01-01', to: new Date().toISOString().slice(0, 10) }), [v]); // eslint-disable-line
  const cards = [['Sales (confirmed orders)', inr(s.sales), TrendingUp, 'green'], ['Receipts incl. advances', inr(s.receipts), Wallet, 'blue'], ['Customer outstanding', inr(s.outstanding), Banknote, 'orange'], ['Purchases (received)', inr(s.purchases), ReceiptText, 'lavender'], ['Supplier payables', inr(s.payables), Landmark, 'orange'], ['Operating expenses', inr(s.expenses), TrendingDown, 'navy'], ['Payroll paid / due', inr(s.payroll), Users2, 'mint'], ['Indicative surplus', inr(s.profit), PiggyBank, s.profit >= 0 ? 'green' : 'orange']];
  return (
    <div className="space-y-3">
      <PageHeader title="Financial Summary" description="Derived from orders, receipts, purchases, expenses and payroll. Prototype only – not a certified accounting or GST filing system." icon={Wallet} />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">{cards.map(([l, v2, i, t], k) => <KpiCard key={l} label={l} value={v2} icon={i} tint={t} index={k} />)}</div>
      <div className="card p-3"><h3 className="text-[13px] font-semibold text-navy-800 mb-2">Sales vs Collections</h3><div className="h-[260px]"><ResponsiveContainer><BarChart data={d.salesM}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" /><XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11 }} tickFormatter={(x) => '₹' + compact(x)} axisLine={false} tickLine={false} width={52} /><Tooltip formatter={(x) => inr(x)} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /><Bar dataKey="Sales" fill="#2a9d62" radius={[3, 3, 0, 0]} /><Bar dataKey="Collections" fill="#4a90e2" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
    </div>
  );
}

export function NcsTcp() {
  return (
    <div className="space-y-3">
      <div className="flex gap-3 items-start bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-xs leading-relaxed"><AlertTriangle size={16} className="shrink-0 mt-0.5" /><p><b>Configuration only.</b> This checklist does not assume or confirm NCS-TCP certification or regulatory compliance. Enter each applicable criterion from the current official guidelines, attach evidence references, and have authorised personnel verify the status.</p></div>
      <EntityPage entity="ncsTcpCriteria" title="NCS-TCP Compliance Reference" />
    </div>
  );
}
