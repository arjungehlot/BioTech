// Purchase-order line helpers. Legacy single-line POs (no `items`) are normalised to one line.
import { dataService as ds } from '../services/dataService';
const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const poItems = (po) => (po && Array.isArray(po.items) && po.items.length ? po.items : po && po.materialId ? [{ materialId: po.materialId, qty: po.qty, rate: po.rate, discount: po.discount || 0, taxPct: po.taxPct ?? 0 }] : []);
export const lineBase = (i) => (Number(i.qty) || 0) * (Number(i.rate) || 0);
export const lineAmount = (i) => r2((lineBase(i) - (Number(i.discount) || 0)) * (1 + (Number(i.taxPct) || 0) / 100));
export const poSummary = (po) => { const it = poItems(po); if (!it.length) return '–'; const first = (ds.get('rawMaterials', it[0].materialId) || {}).name || it[0].materialId; return it.length > 1 ? `${first} + ${it.length - 1} more` : first; };
export function poTotals(items) {
  const sub = r2(items.reduce((s, i) => s + lineBase(i), 0));
  const discount = r2(items.reduce((s, i) => s + (Number(i.discount) || 0), 0));
  const tax = r2(items.reduce((s, i) => s + (lineBase(i) - (Number(i.discount) || 0)) * ((Number(i.taxPct) || 0) / 100), 0));
  return { sub, discount, tax, total: r2(sub - discount + tax) };
}
