import { dataService as ds } from '../services/dataService';
import { fmtDate, inr, num, pct } from './format';

export const defaultLabel = (r) => (r ? r.name || r.title || r.equipment || r.id : '');
export function refText(f, id) { if (!id) return ''; const r = ds.get(f.ref, id); if (!r) return id; return f.refLabel ? f.refLabel(r) : defaultLabel(r); }
export function refOptions(f, values) {
  return ds.list(f.ref).filter((r) => (f.refFilter ? f.refFilter(r, values || {}) : true)).map((r) => ({ value: r.id, label: f.refLabel ? f.refLabel(r) : defaultLabel(r), sub: f.refSub ? f.refSub(r) : r.id }));
}
export function displayValue(f, v) {
  if (v === undefined || v === null || v === '') return '–';
  switch (f.type) { case 'money': return inr(v); case 'number': return num(v, f.decimals || 0); case 'percent': return pct(v); case 'date': return fmtDate(v); case 'ref': return refText(f, v); case 'checkbox': return v ? 'Yes' : 'No'; default: return String(v); }
}
export function columnFromField(f) {
  const base = { key: f.name, label: f.colLabel || f.label };
  if (f.name === 'id') return { ...base, type: 'mono' };
  if (f.type === 'ref') return { ...base, accessor: (r) => refText(f, r[f.name]), csv: (r) => refText(f, r[f.name]) };
  if (f.badge || (f.type === 'select' && /status|result|priority|type$/i.test(f.name) && f.badge !== false && f.options && f.options.length <= 12 && /status|result|priority/i.test(f.name))) return { ...base, type: 'status' };
  if (['money', 'number', 'percent', 'date'].includes(f.type)) return { ...base, type: f.type, decimals: f.decimals };
  if (f.type === 'checkbox') return { ...base, accessor: (r) => (r[f.name] ? 'Yes' : 'No') };
  return base;
}
export function buildColumns(cfg) {
  const byName = Object.fromEntries(cfg.fields.map((f) => [f.name, f]));
  const idCol = { key: 'id', label: cfg.idLabel || 'ID', type: 'mono' };
  return (cfg.cols || cfg.fields.map((f) => f.name)).map((c) => {
    if (typeof c === 'object') return c;
    if (c === 'id') return idCol;
    const f = byName[c]; if (f) return columnFromField(f); const lab = c === 'batchId' ? 'Batch' : c.replace(/([A-Z])/g, ' $1').replace(/^./, (x) => x.toUpperCase()).replace(/ Id$/, ''); return { key: c, label: lab, type: /Qty$/.test(c) ? 'number' : undefined };
  });
}
export function cleanValues(cfg, values) {
  const out = {};
  cfg.fields.forEach((f) => {
    if (f.formHidden || f.computed) return; let v = values[f.name];
    if (['number', 'money', 'percent'].includes(f.type)) { if (v === undefined || v === '' || Number.isNaN(v)) { return; } out[f.name] = Number(v); return; }
    if (v === undefined || v === null) v = f.type === 'checkbox' ? false : ''; out[f.name] = typeof v === 'string' ? v.trim() : v;
  });
  return out;
}
export function saveEntity(cfg, mode, existing, values) {
  let rec = { ...(mode === 'edit' ? existing : {}), ...cleanValues(cfg, values), ...(cfg.lineItems ? { [cfg.lineItems.key]: values[cfg.lineItems.key] || [] } : {}) };
  if (cfg.compute) rec = { ...rec, ...cfg.compute(rec, mode === 'edit' ? existing : undefined) };
  if (cfg.validate) cfg.validate(rec, mode === 'edit' ? existing : undefined);
  const saved = mode === 'add' ? ds.create(cfg.collection, rec) : ds.update(cfg.collection, existing.id, rec);
  if (cfg.afterSave) cfg.afterSave(saved, mode === 'edit' ? existing : undefined);
  return saved;
}
export function removeEntity(cfg, row) {
  const reason = cfg.lockReason ? cfg.lockReason(row) : null; if (reason) throw new Error(reason);
  if (cfg.beforeDelete) cfg.beforeDelete(row);
  ds.remove(cfg.collection, row.id); if (cfg.afterDelete) cfg.afterDelete(row);
}
export function expandOf(cfg) {
  if (!cfg.expandFields || !cfg.expandFields.length) return null;
  const fs = cfg.expandFields.map((n) => cfg.fields.find((f) => f.name === n)).filter(Boolean);
  return (row) => { const parts = fs.filter((f) => row[f.name] && String(row[f.name]).length > 0); if (!parts.length) return null; if (!parts.some((f) => String(row[f.name]).length > 38)) return null; return parts.map((f) => `${f.label}: ${row[f.name]}`).join('\n'); };
}
