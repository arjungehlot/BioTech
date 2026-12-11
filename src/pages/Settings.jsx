import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Building2, Bell, Database, Download, Hash, RotateCcw, Save, Settings2, ShieldCheck, Upload, Plus } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { AccessDenied } from '../components/crud/EntityPage';
import { dataService as ds, DEFAULT_NUMBERING, SEED } from '../services/dataService';
import { ACTIONS, GROUPS, authService } from '../services/authService';
import { downloadFile } from '../lib/csv';
import { useDb, usePerm } from '../context/hooks';
import { fmtDateTime } from '../lib/format';

const Guard = ({ children }) => { const can = usePerm(); return can('settings', 'view') ? children : <AccessDenied />; };
const Field = ({ label, children, full }) => <div className={full ? 'col-span-2' : 'col-span-2 sm:col-span-1'}><label className="label">{label}</label>{children}</div>;

export function Roles() {
  useDb(); const can = usePerm(); const roles = ds.list('roles'); const [rid, setRid] = useState(roles[0] && roles[0].id); const role = ds.get('roles', rid) || roles[0]; const [newName, setNewName] = useState(''); const [confirm, setConfirm] = useState(null);
  const locked = role && role.name === 'Super Admin'; const canEdit = can('settings', 'edit') && !locked;
  const toggle = (g, a) => { const cur = (role.permissions || {})[g] || []; const next = cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]; if (a !== 'view' && !next.includes('view') && next.length) next.push('view'); const perms = { ...role.permissions, [g]: a === 'view' && cur.includes('view') ? [] : next }; ds.update('roles', role.id, { permissions: perms }, { summary: `Permission changed: ${g}` }); };
  const add = () => { if (!newName.trim()) return; const p = {}; GROUPS.forEach(([g]) => (p[g] = g === 'overview' ? ['view'] : [])); const r = ds.create('roles', { name: newName.trim(), description: 'Custom role', permissions: p }); setNewName(''); setRid(r.id); toast.success('Role created'); };
  const del = () => { const inUse = ds.list('users').some((u) => u.roleId === role.id); if (inUse) return toast.error('Role is assigned to users'); setConfirm(true); };
  return (
    <Guard><div>
      <PageHeader title="Role & Permission Management" description="Page-level (view) and action-level permissions per role. Demonstration only – not a security boundary; real authorisation needs a trusted backend." icon={ShieldCheck} />
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-3">
        <div className="card p-2 space-y-0.5 h-fit">{roles.map((r) => <button key={r.id} onClick={() => setRid(r.id)} className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[12.5px] ${r.id === role.id ? 'bg-primary-600 text-white font-medium' : 'hover:bg-slate-100'}`}>{r.name}</button>)}
          {can('settings', 'create') && <div className="pt-2 mt-2 border-t border-slate-100 flex gap-1"><input className="input" placeholder="New role name" value={newName} onChange={(e) => setNewName(e.target.value)} /><button className="btn-primary !px-2" onClick={add} aria-label="Add role"><Plus size={14} /></button></div>}</div>
        <div className="card overflow-x-auto"><div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between"><div><h3 className="text-[13px] font-semibold text-navy-800">{role.name}</h3><p className="text-[11px] text-slate-500">{locked ? 'Super Admin always has full access.' : 'Tick the actions this role may perform in each module.'}</p></div>{canEdit && can('settings', 'delete') && <button className="btn-outline !text-red-600" onClick={del}>Delete role</button>}</div>
          <table className="w-full"><thead><tr><th className="th">Module (page-level)</th>{ACTIONS.map((a) => <th key={a} className="th text-center capitalize">{a}</th>)}</tr></thead>
            <tbody>{GROUPS.map(([g, label]) => <tr key={g}><td className="td font-medium">{label}</td>{ACTIONS.map((a) => <td key={a} className="td text-center"><input type="checkbox" aria-label={`${label} ${a}`} disabled={!canEdit} checked={locked || ((role.permissions || {})[g] || []).includes(a)} onChange={() => toggle(g, a)} /></td>)}</tr>)}</tbody></table></div>
      </div>
      <ConfirmDialog open={!!confirm} danger title="Delete role?" message={`${role.name} will be removed.`} onCancel={() => setConfirm(null)} onConfirm={() => { ds.remove('roles', role.id); setRid(null); setConfirm(null); toast.success('Role deleted'); }} />
    </div></Guard>
  );
}

function useObj(name) { useDb(); const [v, setV] = useState(ds.getObj(name)); useEffect(() => setV(ds.getObj(name)), [name]); return [v, setV]; }
export function CompanySettings() {
  const [c, setC] = useObj('company'); const can = usePerm(); const set = (k, x) => setC({ ...c, [k]: x });
  return <Guard><div className="max-w-3xl"><PageHeader title="Company Settings" description="Used on documents and the application header." icon={Building2} />
    <div className="card p-4 grid grid-cols-2 gap-3">{[['name', 'Company Name'], ['tagline', 'Tagline'], ['phone', 'Phone'], ['email', 'Email'], ['gstin', 'GSTIN'], ['pan', 'PAN'], ['website', 'Website']].map(([k, l]) => <Field key={k} label={l}><input className="input" value={c[k] || ''} onChange={(e) => set(k, e.target.value)} /></Field>)}<Field label="Address" full><textarea className="input" rows={2} value={c.address || ''} onChange={(e) => set('address', e.target.value)} /></Field>
      <div className="col-span-2 flex justify-end"><button className="btn-primary" disabled={!can('settings', 'edit')} onClick={() => { ds.setObj('company', c); ds.audit('Updated', 'company', 'company', 'Company settings updated'); toast.success('Company settings saved'); }}><Save size={14} />Save</button></div></div></div></Guard>;
}
export function NotificationSettings() {
  const [s, setS] = useObj('settings'); const can = usePerm(); const n = s.notifications || {}; const t = s.thresholds || {};
  const labels = { lowStock: 'Low stock', expiry: 'Expiring materials', pendingQc: 'Pending QC', delays: 'Production delays', hardening: 'Hardening activities due', orders: 'Pending orders', dispatch: 'Pending dispatches', payments: 'Outstanding payments', complaints: 'Farmer complaints', calibration: 'Equipment calibration due', documents: 'Document expiry' };
  const th = { expiryDays: 'Material expiry window (days)', calibrationDays: 'Calibration due window (days)', docExpiryDays: 'Document expiry window (days)', stagnantBatchDays: 'Batch stagnation (days w/o activity)', hardeningDueDays: 'Hardening due window (days)' };
  return <Guard><div className="max-w-3xl"><PageHeader title="Notification Settings" description="Choose which alerts are generated and their thresholds." icon={Bell} />
    <div className="card p-4 space-y-4"><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{Object.entries(labels).map(([k, l]) => <label key={k} className="flex items-center gap-2 text-[12.5px]"><input type="checkbox" checked={n[k] !== false} onChange={(e) => setS({ ...s, notifications: { ...n, [k]: e.target.checked } })} />{l}</label>)}</div>
      <div className="grid grid-cols-2 gap-3">{Object.entries(th).map(([k, l]) => <Field key={k} label={l}><input type="number" min={1} className="input" value={t[k] ?? ''} onChange={(e) => setS({ ...s, thresholds: { ...t, [k]: Number(e.target.value) } })} /></Field>)}</div>
      <div className="flex justify-end"><button className="btn-primary" disabled={!can('settings', 'edit')} onClick={() => { ds.setObj('settings', s); toast.success('Notification settings saved'); }}><Save size={14} />Save</button></div></div></div></Guard>;
}
export function NumberingSettings() {
  const [s, setS] = useObj('settings'); const can = usePerm(); const num = s.numbering || {}; const [q, setQ] = useState('');
  const keys = Object.keys(DEFAULT_NUMBERING).filter((k) => !['auditLogs', 'roles'].includes(k) && k.toLowerCase().includes(q.toLowerCase()));
  const get = (k) => ({ ...DEFAULT_NUMBERING[k], ...(num[k] || {}) });
  const upd = (k, p) => setS({ ...s, numbering: { ...num, [k]: { ...(num[k] || {}), ...p } } });
  return <Guard><div className="max-w-3xl"><PageHeader title="Numbering Configuration" description="Prefix and padding for generated IDs. Use {YYYY} for the current year. Changes apply to new records only." icon={Hash}><input className="input !w-48" placeholder="Filter…" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn-primary" disabled={!can('settings', 'edit')} onClick={() => { ds.setObj('settings', s); toast.success('Numbering saved'); }}><Save size={14} />Save</button></PageHeader>
    <div className="card overflow-x-auto"><table className="w-full"><thead><tr>{['Collection', 'Prefix', 'Digits', 'Next ID preview'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>{keys.map((k) => { const c = get(k); const prev = String(c.prefix).replace('{YYYY}', new Date().getFullYear()) + '#'.repeat(1) + ' (e.g. ' + String(c.prefix).replace('{YYYY}', new Date().getFullYear()) + '1'.padStart(c.pad || 3, '0') + ')'; return <tr key={k}><td className="td font-medium">{k}</td><td className="td"><input className="input !w-44" value={c.prefix} onChange={(e) => upd(k, { prefix: e.target.value })} /></td><td className="td"><input type="number" min={1} max={8} className="input !w-20" value={c.pad} onChange={(e) => upd(k, { pad: Number(e.target.value) })} /></td><td className="td text-slate-500 font-mono text-[12px]">{prev.replace('#', '')}</td></tr>; })}</tbody></table></div></div></Guard>;
}
export function Backup() {
  useDb(); const can = usePerm(); const fileRef = useRef(null); const fileRef2 = useRef(null); const [confirm, setConfirm] = useState(null); const [coll, setColl] = useState('customers');
  const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  const exportAll = () => { downloadFile(`ruddhi-erp-backup-${stamp()}.json`, JSON.stringify(ds.exportAll(), null, 1), 'application/json'); ds.audit('Exported', 'backup', 'all', 'Full backup exported'); toast.success('Backup downloaded'); };
  const readFile = (file, cb) => { const r = new FileReader(); r.onload = () => { try { cb(JSON.parse(String(r.result))); } catch { toast.error('That file is not valid JSON'); } }; r.readAsText(file); };
  const onRestore = (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; readFile(f, (json) => setConfirm({ title: 'Restore from backup?', message: `${f.name} will replace the matching collections in this browser. Export a backup first if unsure.`, run: () => { try { const n = ds.importAll(json); toast.success(`Restored ${n} collections`); } catch (err) { toast.error(err.message); } } })); };
  const onImportColl = (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; readFile(f, (json) => setConfirm({ title: `Import into “${coll}”?`, message: 'The existing records of this collection will be replaced by the JSON array in the file.', run: () => { try { ds.importCollection(coll, Array.isArray(json) ? json : json.data && json.data[coll]); toast.success('Collection imported'); } catch (err) { toast.error(err.message); } } })); };
  const logs = ds.list('auditLogs').slice(-1)[0];
  return <Guard><div className="max-w-3xl space-y-3"><PageHeader title="Data Backup & Restore" description="All data lives in this browser's localStorage. Export regularly; clearing browser data erases it." icon={Database} />
    <div className="card p-4 grid sm:grid-cols-3 gap-3">
      <div className="border border-slate-200 rounded-xl p-3"><Download className="text-primary-600 mb-2" size={18} /><h4 className="text-[13px] font-semibold">Export backup (JSON)</h4><p className="text-xs text-slate-500 mb-3">Download every collection as one JSON file.</p><button className="btn-primary" onClick={exportAll}>Download backup</button></div>
      <div className="border border-slate-200 rounded-xl p-3"><Upload className="text-primary-600 mb-2" size={18} /><h4 className="text-[13px] font-semibold">Restore / import JSON</h4><p className="text-xs text-slate-500 mb-3">Restore a previously exported backup file.</p><input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onRestore} /><button className="btn-outline" disabled={!can('settings', 'edit')} onClick={() => fileRef.current.click()}>Choose file…</button></div>
      <div className="border border-red-200 bg-red-50/40 rounded-xl p-3"><RotateCcw className="text-red-600 mb-2" size={18} /><h4 className="text-[13px] font-semibold">Reset to sample data</h4><p className="text-xs text-slate-500 mb-3">Discard all changes and reload demo data.</p><button className="btn-danger" disabled={!can('settings', 'delete')} onClick={() => setConfirm({ title: 'Reset all data?', message: 'All your changes will be lost and sample data restored.', danger: true, run: () => { ds.resetToSeed(); toast.success('Sample data restored'); } })}>Reset data</button></div>
    </div>
    <div className="card p-4"><h4 className="text-[13px] font-semibold mb-2">Single collection import / export</h4><div className="flex flex-wrap items-center gap-2"><select className="input !w-56" value={coll} onChange={(e) => setColl(e.target.value)}>{Object.keys(SEED).filter((k) => Array.isArray(SEED[k])).map((k) => <option key={k}>{k}</option>)}</select>
      <button className="btn-outline" onClick={() => downloadFile(`${coll}.json`, JSON.stringify(ds.list(coll), null, 1), 'application/json')}><Download size={13} />Export JSON</button><input ref={fileRef2} type="file" accept="application/json,.json" hidden onChange={onImportColl} /><button className="btn-outline" disabled={!can('settings', 'edit')} onClick={() => fileRef2.current.click()}><Upload size={13} />Import JSON</button></div>
      <p className="text-[11px] text-slate-400 mt-2">{ds.list(coll).length} records in “{coll}”. Last activity: {logs ? fmtDateTime(logs.ts) : '–'}</p></div>
    <ConfirmDialog open={!!confirm} {...(confirm || {})} confirmLabel="Continue" onCancel={() => setConfirm(null)} onConfirm={() => { const c = confirm; setConfirm(null); c.run(); }} /></div></Guard>;
}
export function Preferences() {
  const [s, setS] = useObj('settings'); const can = usePerm(); const p = s.preferences || {};
  return <Guard><div className="max-w-2xl"><PageHeader title="Application Preferences" description="Display preferences for this browser." icon={Settings2} />
    <div className="card p-4 grid grid-cols-2 gap-3"><Field label="Theme"><select className="input" value={p.theme || 'light'} onChange={(e) => setS({ ...s, preferences: { ...p, theme: e.target.value } })}><option value="light">Light (default)</option></select></Field>
      <Field label="Table density"><select className="input" value={p.density || 'compact'} onChange={(e) => setS({ ...s, preferences: { ...p, density: e.target.value } })}><option value="compact">Compact</option><option value="comfortable">Comfortable</option></select></Field>
      <Field label="Default tax % for new orders"><input type="number" className="input" value={s.defaultTaxPct ?? 5} onChange={(e) => setS({ ...s, defaultTaxPct: Number(e.target.value) })} /></Field>
      <div className="col-span-2 flex justify-end"><button className="btn-primary" disabled={!can('settings', 'edit')} onClick={() => { ds.setObj('settings', s); toast.success('Preferences saved'); }}><Save size={14} />Save</button></div></div></div></Guard>;
}
