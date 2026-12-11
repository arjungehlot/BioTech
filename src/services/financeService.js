import { dataService as ds } from './dataService';
import { orderService } from './orderService';
import { round2 } from '../lib/format';
const sum = (a, k) => a.reduce((s, r) => s + (Number(r[k]) || 0), 0);
const today = () => ds.today();

export const financeService = {
  invoiceView(inv) {
    const paid = Math.min(inv.total, orderService.paid(inv.orderId)); const balance = round2(inv.total - paid);
    const status = balance <= 0 ? 'Paid' : inv.dueDate < today() ? 'Overdue' : paid > 0 ? 'Partially Paid' : 'Unpaid';
    return { ...inv, paid, balance, status };
  },
  invoices() { return ds.list('invoices').map((i) => this.invoiceView(i)); },
  outstandingTotal() { return round2(sum(this.invoices(), 'balance')); },
  customerOutstanding() {
    const m = {}; this.invoices().forEach((i) => { const r = (m[i.customerId] ||= { id: i.customerId, customerId: i.customerId, invoiced: 0, paid: 0, balance: 0, invoices: 0, oldestDue: '' }); r.invoiced += i.total; r.paid += i.paid; r.balance += i.balance; r.invoices++; if (i.balance > 0 && (!r.oldestDue || i.dueDate < r.oldestDue)) r.oldestDue = i.dueDate; });
    return Object.values(m).filter((r) => r.balance > 0).map((r) => ({ ...r, balance: round2(r.balance) }));
  },
  poPaid(poId) { return round2(sum(ds.list('payments').filter((p) => p.type === 'Supplier Payment' && p.poId === poId), 'amount')); },
  supplierPayables() {
    const m = {}; ds.list('purchaseOrders').filter((p) => p.approvalStatus === 'Approved' && p.receiptStatus !== 'Pending').forEach((p) => { const r = (m[p.supplierId] ||= { id: p.supplierId, supplierId: p.supplierId, billed: 0, paid: 0, balance: 0, pos: 0 }); r.billed += p.total; r.paid += this.poPaid(p.id); r.pos++; });
    return Object.values(m).map((r) => ({ ...r, balance: round2(r.billed - r.paid) })).filter((r) => r.balance > 0.5);
  },
  cashBook() {
    const rows = [];
    ds.list('payments').forEach((p) => rows.push({ id: p.id, date: p.date, particulars: p.type === 'Receipt' ? `Receipt – ${(ds.get('customers', p.customerId) || {}).name || p.orderId}` : `Supplier payment – ${(ds.get('suppliers', p.supplierId) || {}).name || p.poId}`, mode: p.mode, inflow: p.type === 'Receipt' ? p.amount : 0, outflow: p.type === 'Receipt' ? 0 : p.amount }));
    ds.list('salesOrders').filter((o) => o.advance > 0 && o.status !== 'Draft').forEach((o) => rows.push({ id: 'ADV-' + o.id, date: o.date, particulars: `Advance – ${o.id}`, mode: 'Advance', inflow: o.advance, outflow: 0 }));
    ds.list('expenses').forEach((e) => rows.push({ id: e.id, date: e.date, particulars: `Expense – ${e.category}`, mode: e.mode, inflow: 0, outflow: e.amount }));
    ds.list('incomes').forEach((e) => rows.push({ id: e.id, date: e.date, particulars: `Income – ${e.source}`, mode: 'Other', inflow: e.amount, outflow: 0 }));
    rows.sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id)); let bal = 0;
    return rows.map((r) => { bal = round2(bal + r.inflow - r.outflow); return { ...r, balance: bal }; });
  },
  taxRecords() {
    const out = ds.list('invoices').map((i) => { const o = ds.get('salesOrders', i.orderId) || {}; const base = round2(i.total / (1 + (o.taxPct || 0) / 100)); return { id: i.id, date: i.date, type: 'Output Tax (Sales)', party: (ds.get('customers', i.customerId) || {}).name, taxable: base, taxPct: o.taxPct || 0, tax: round2(i.total - base) }; });
    const inn = ds.list('purchaseOrders').filter((p) => p.approvalStatus === 'Approved' && p.receiptStatus !== 'Pending').map((p) => { const base = round2(p.total / (1 + p.taxPct / 100)); return { id: p.id, date: p.date, type: 'Input Tax (Purchases)', party: (ds.get('suppliers', p.supplierId) || {}).name, taxable: base, taxPct: p.taxPct, tax: round2(p.total - base) }; });
    return [...out, ...inn].sort((a, b) => b.date.localeCompare(a.date));
  },
  summary() {
    const sales = sum(ds.list('salesOrders').filter((o) => !['Draft', 'Cancelled'].includes(o.status)), 'total');
    const receipts = sum(ds.list('payments').filter((p) => p.type === 'Receipt'), 'amount') + sum(ds.list('salesOrders').filter((o) => o.status !== 'Draft' && o.status !== 'Cancelled'), 'advance');
    const supplierPaid = sum(ds.list('payments').filter((p) => p.type === 'Supplier Payment'), 'amount');
    const purchases = sum(ds.list('purchaseOrders').filter((p) => p.approvalStatus === 'Approved' && p.receiptStatus !== 'Pending'), 'total');
    const expenses = sum(ds.list('expenses'), 'amount'); const income = sum(ds.list('incomes'), 'amount'); const payroll = sum(ds.list('payroll'), 'net');
    return { sales, receipts, outstanding: this.outstandingTotal(), purchases, supplierPaid, payables: round2(purchases - supplierPaid), expenses, income, payroll, profit: round2(sales + income - purchases - expenses - payroll) };
  },
};
