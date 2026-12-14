// Sales line helpers (quotations + customer orders). Legacy single-product records are normalised to one line.
import { dataService as ds } from '../services/dataService';
import { fail } from '../services/validationService';
import { poTotals } from './po';
const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const saleItems = (rec) => (rec && Array.isArray(rec.items) && rec.items.length ? rec.items : rec && rec.productId ? [{ productId: rec.productId, qty: rec.qty, rate: rec.unitPrice, discount: rec.discount || 0, taxPct: rec.taxPct ?? 0 }] : []);
export const saleSummary = (rec) => { const it = saleItems(rec); if (!it.length) return '–'; const first = (ds.get('products', it[0].productId) || {}).name || it[0].productId; return it.length > 1 ? `${first} + ${it.length - 1} more` : first; };
// Flat compatibility fields so reports, allocation, dispatch and invoicing keep working off qty / total.
export function saleCompat(rawItems) {
  const items = (rawItems || []).map((i) => ({ productId: i.productId, qty: Number(i.qty), rate: Number(i.rate), discount: Number(i.discount) || 0, taxPct: Number(i.taxPct) || 0 }));
  const t = poTotals(items); const q = items.reduce((x, i) => x + i.qty, 0);
  return { items, discount: t.discount, productId: items[0] ? items[0].productId : '', qty: q, unitPrice: q ? r2(t.sub / q) : 0, taxPct: t.sub ? r2((t.tax / t.sub) * 100) : 0, itemCount: items.length, subtotal: t.sub, taxAmount: t.tax, total: t.total };
}
export function validateSaleItems(items, what) {
  const list = items || []; if (!list.length) fail(`Add at least one item to the ${what}`);
  const seen = new Set();
  list.forEach((i, n) => { const row = `Item ${n + 1}`; if (!i.productId) fail(`${row}: select a product`); if (seen.has(i.productId)) fail(`${row}: product is already added – increase its quantity instead`); seen.add(i.productId); if (!(i.qty > 0) || !Number.isInteger(Number(i.qty))) fail(`${row}: quantity must be a whole number greater than 0`); if (!(i.rate >= 0)) fail(`${row}: enter a valid rate`); const d = Number(i.discount) || 0; if (d < 0 || d > i.qty * i.rate) fail(`${row}: discount cannot exceed the line amount`); });
}
