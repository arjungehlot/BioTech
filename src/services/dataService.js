// Central repository: loads seed JSON, persists to localStorage, maintains audit log, emits change events.
import { storageService as storage } from './storageService';
import { TODAY_ISO } from '../lib/format';

const seedModules = import.meta.glob('../data/*.json', { eager: true });
export const SEED = {};
Object.entries(seedModules).forEach(([p, m]) => { SEED[p.split('/').pop().replace('.json', '')] = m.default ?? m; });
const OBJECT_COLLECTIONS = ['company', 'settings'];
const clone = (x) => JSON.parse(JSON.stringify(x));

export const DEFAULT_NUMBERING = {
  employees: { prefix: 'EMP-', pad: 3 }, suppliers: { prefix: 'SUP-', pad: 3 }, customers: { prefix: 'CUS-', pad: 3 }, products: { prefix: 'PRD-', pad: 3 },
  rawMaterials: { prefix: 'MAT-', pad: 3 }, locations: { prefix: 'LOC-', pad: 3 }, departments: { prefix: 'DEP-', pad: 3 }, designations: { prefix: 'DSG-', pad: 3 },
  motherPlants: { prefix: 'MP-', pad: 3 }, motherInspections: { prefix: 'MPI-', pad: 3 }, explantCollections: { prefix: 'EXP-', pad: 3 }, productionBatches: { prefix: 'RB-G9-{YYYY}-', pad: 3 },
  cultureInitiation: { prefix: 'INI-', pad: 3 }, multiplicationCycles: { prefix: 'MUL-', pad: 3 }, rootingRecords: { prefix: 'ROT-', pad: 3 }, primaryHardening: { prefix: 'PH-', pad: 3 },
  secondaryHardening: { prefix: 'SH-', pad: 3 }, hardeningActivities: { prefix: 'HA-', pad: 3 }, qcPlans: { prefix: 'QCP-', pad: 3 }, qcInspections: { prefix: 'QC-', pad: 3 },
  ncrs: { prefix: 'NCR-', pad: 3 }, capas: { prefix: 'CAPA-', pad: 3 }, inventory: { prefix: 'LOT-', pad: 3 }, stockMovements: { prefix: 'SM-', pad: 4 },
  purchaseOrders: { prefix: 'PO-{YYYY}-', pad: 3 }, requisitions: { prefix: 'PR-', pad: 3 }, supplierQuotations: { prefix: 'SQ-', pad: 3 }, goodsReceipts: { prefix: 'GRN-', pad: 3 },
  supplierBills: { prefix: 'BILL-', pad: 3 }, purchaseReturns: { prefix: 'PRT-', pad: 3 }, enquiries: { prefix: 'ENQ-', pad: 3 }, quotations: { prefix: 'QT-{YYYY}-', pad: 3 },
  salesOrders: { prefix: 'SO-{YYYY}-', pad: 3 }, invoices: { prefix: 'INV-{YYYY}-', pad: 3 }, batchAllocations: { prefix: 'ALC-', pad: 3 }, packingLists: { prefix: 'PKL-', pad: 3 },
  dispatches: { prefix: 'DSP-', pad: 3 }, farmerTickets: { prefix: 'TKT-', pad: 3 }, fieldVisits: { prefix: 'FV-', pad: 3 }, farmers: { prefix: 'FB-', pad: 3 },
  attendance: { prefix: 'ATT-', pad: 4 }, leaves: { prefix: 'LV-', pad: 3 }, shifts: { prefix: 'SFT-', pad: 3 }, payroll: { prefix: 'PAY-', pad: 3 }, salaryStructures: { prefix: 'SAL-', pad: 3 },
  employeeDocuments: { prefix: 'DOC-', pad: 3 }, expenses: { prefix: 'EXPN-', pad: 3 }, incomes: { prefix: 'INC-', pad: 3 }, payments: { prefix: 'PMT-', pad: 3 }, bankTransactions: { prefix: 'BNK-', pad: 3 },
  sopDocuments: { prefix: 'SOP-', pad: 3 }, docVersions: { prefix: 'DV-', pad: 3 }, trainings: { prefix: 'TRN-', pad: 3 }, maintenance: { prefix: 'MNT-', pad: 3 }, audits: { prefix: 'AUD-', pad: 3 },
  ncsTcpCriteria: { prefix: 'NCS-', pad: 3 }, users: { prefix: 'USR-', pad: 3 }, roles: { prefix: 'ROLE-', pad: 3 }, approvalRules: { prefix: 'APR-', pad: 3 }, auditLogs: { prefix: 'LOG-', pad: 4 },
};

let db = {}; let version = 0; const listeners = new Set();
const emit = () => { version++; listeners.forEach((l) => l()); };

function validShape(name, v, seed) { return OBJECT_COLLECTIONS.includes(name) ? v && typeof v === 'object' && !Array.isArray(v) : Array.isArray(v) && (!seed.length || typeof v[0] === 'object'); }
function init() {
  db = {};
  Object.entries(SEED).forEach(([name, seed]) => {
    const stored = storage.get(name);
    db[name] = stored !== undefined && validShape(name, stored, Array.isArray(seed) ? seed : []) ? stored : clone(seed);
    if (stored !== undefined && db[name] !== stored) storage.set(name, db[name]);
    // Records created before creation-stamping existed: mark non-seed records as new (once).
    if (Array.isArray(db[name]) && Array.isArray(seed) && name !== 'auditLogs' && db[name] !== undefined) {
      const ids = new Set(seed.map((r) => r && r.id)); const now = new Date().toISOString(); let changed = false;
      db[name] = db[name].map((r) => { if (r && typeof r === 'object' && r.id && !r._createdAt && !ids.has(r.id)) { changed = true; return { ...r, _createdAt: now }; } return r; });
      if (changed) storage.set(name, db[name]);
    }
  });
}
init();
const persist = (name) => storage.set(name, db[name]);

export const dataService = {
  subscribe(l) { listeners.add(l); return () => listeners.delete(l); },
  getVersion: () => version,
  names: () => Object.keys(db),
  list: (name) => (Array.isArray(db[name]) ? db[name] : []),
  get: (name, id) => (Array.isArray(db[name]) ? db[name].find((r) => r.id === id) : undefined),
  getObj: (name) => db[name] || {},
  setObj(name, value) { db[name] = value; persist(name); emit(); },
  where: (name, fn) => dataService.list(name).filter(fn),
  nextId(name) {
    const settings = db.settings || {}; const cfg = { ...(DEFAULT_NUMBERING[name] || { prefix: name.slice(0, 3).toUpperCase() + '-', pad: 3 }), ...((settings.numbering || {})[name] || {}) };
    const prefix = String(cfg.prefix).replace('{YYYY}', new Date().getFullYear()); let max = 0;
    dataService.list(name).forEach((r) => { if (typeof r.id === 'string' && r.id.startsWith(prefix)) { const n = parseInt(r.id.slice(prefix.length), 10); if (!isNaN(n) && n > max) max = n; } });
    return prefix + String(max + 1).padStart(Number(cfg.pad) || 3, '0');
  },
  create(name, rec, { silent = false, summary } = {}) {
    if (!Array.isArray(db[name])) db[name] = [];
    const record = { ...rec }; if (!record.id) record.id = dataService.nextId(name);
    if (name !== 'auditLogs' && !record._createdAt) record._createdAt = new Date().toISOString();
    if (db[name].some((r) => r.id === record.id)) throw new Error(`Duplicate ID ${record.id}`);
    db[name] = [...db[name], record]; persist(name);
    if (!silent) dataService.audit('Created', name, record.id, summary);
    emit(); return record;
  },
  update(name, id, patch, { silent = false, summary } = {}) {
    const i = db[name].findIndex((r) => r.id === id); if (i < 0) throw new Error('Record not found: ' + id);
    const rec = { ...db[name][i], ...patch, id }; db[name] = db[name].map((r, k) => (k === i ? rec : r)); persist(name);
    if (!silent) dataService.audit('Updated', name, id, summary);
    emit(); return rec;
  },
  remove(name, id, { silent = false } = {}) {
    db[name] = db[name].filter((r) => r.id !== id); persist(name);
    if (!silent) dataService.audit('Deleted', name, id);
    emit();
  },
  audit(action, entity, recordId, summary) {
    if (entity === 'auditLogs') return;
    const user = storage.get('currentUserId'); const u = (db.users || []).find((x) => x.id === user) || (db.users || [])[0];
    const logs = db.auditLogs || []; const rec = { id: dataService.nextId('auditLogs'), ts: new Date().toISOString(), user: u ? u.name : 'System', action, entity, recordId, summary: summary || `${action} ${recordId}` };
    db.auditLogs = [...logs, rec].slice(-1000); persist('auditLogs');
  },
  exportAll() { return { app: 'ruddhi-biotech-erp', version: 1, exportedAt: new Date().toISOString(), data: clone(db) }; },
  importAll(json) {
    const data = json && json.data ? json.data : json;
    if (!data || typeof data !== 'object') throw new Error('Invalid backup file');
    const next = {}; let count = 0;
    Object.entries(SEED).forEach(([name, seed]) => { const v = data[name]; if (v !== undefined && validShape(name, v, Array.isArray(seed) ? seed : [])) { next[name] = v; count++; } else next[name] = db[name]; });
    if (!count) throw new Error('No recognisable ERP collections found in file');
    db = next; Object.keys(db).forEach(persist); emit(); return count;
  },
  importCollection(name, rows) { if (!Array.isArray(rows)) throw new Error('Expected an array'); db[name] = rows; persist(name); emit(); },
  resetToSeed() { storage.keys().filter((k) => k !== 'currentUserId').forEach((k) => storage.remove(k)); init(); emit(); },
  today: TODAY_ISO,
};
