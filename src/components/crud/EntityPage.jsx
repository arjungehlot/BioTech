import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Copy, Eye, Pencil, Plus, Trash2, ShieldAlert, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { ENTITIES } from '../../config/entities';
import { dataService as ds } from '../../services/dataService';
import { buildColumns, expandOf, removeEntity, refText } from '../../lib/crud';
import { useDb, usePerm } from '../../context/hooks';
import PageHeader from '../layout/PageHeader';
import DataTable from '../table/DataTable';
import Drawer from '../ui/Drawer';
import ConfirmDialog from '../ui/ConfirmDialog';
import EntityForm from './EntityForm';
import EntityDetail from './EntityDetail';

export default function EntityPage({ entity, title, description, baseFilter: bfProp, defaults, hideAdd, group, extraToolbar, icon }) {
  const cfg = ENTITIES[entity]; const baseFilter = bfProp || cfg.baseFilter; const version = useDb(); const can = usePerm(); const g = group || cfg.group;
  const [params, setParams] = useSearchParams();
  const [drawer, setDrawer] = useState(null); // {mode, id, initial}
  const [confirm, setConfirm] = useState(null); const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const anotherRef = useRef(false);
  useEffect(() => { setLoading(true); const t = setTimeout(() => setLoading(false), 160); return () => clearTimeout(t); }, [entity, title]);
  useEffect(() => { setStatus(''); setFrom(''); setTo(''); setDrawer(null); }, [entity, title]);

  const rows = useMemo(() => ds.list(cfg.collection).map((r) => (cfg.derive ? { ...r, ...cfg.derive(r) } : r)).filter((r) => (baseFilter ? baseFilter(r) : true)), [cfg, version, baseFilter]); // eslint-disable-line
  const columns = useMemo(() => buildColumns(cfg), [cfg]);
  const statusField = cfg.statusField; const dateField = cfg.dateField;
  const statusOptions = useMemo(() => { if (!statusField) return []; const f = cfg.fields.find((x) => x.name === statusField); return (f && f.options) || [...new Set(rows.map((r) => r[statusField]).filter(Boolean))]; }, [cfg, rows, statusField]);
  const data = useMemo(() => rows.filter((r) => (!status || r[statusField] === status) && (!from || (r[dateField] || '') >= from) && (!to || (r[dateField] || '') <= to)), [rows, status, from, to, statusField, dateField]);

  const open = (d) => setDrawer(d); const close = useCallback(() => setDrawer(null), []);
  useEffect(() => { // deep links from header quick-create / global search
    if (params.get('new') && can(g, 'create')) open({ mode: 'add' });
    const v = params.get('view'); if (v) open({ mode: 'view', id: v });
    if (params.get('new') || v) { const p = new URLSearchParams(params); p.delete('new'); p.delete('view'); setParams(p, { replace: true }); }
  }, [params]); // eslint-disable-line

  const lock = (r) => (cfg.lockReason ? cfg.lockReason(r) : null);
  const run = (fn, ok) => { try { fn(); if (ok) toast.success(ok); } catch (e) { toast.error(e.message || 'Action failed'); } };
  const askDelete = (r) => { const reason = lock(r); if (reason) return toast.error(reason); setConfirm({ title: `Delete ${cfg.title}?`, message: `${r.id} will be permanently removed. This cannot be undone.`, onConfirm: () => run(() => removeEntity(cfg, r), `${cfg.title} deleted`) }); };
  const bulkDelete = (sel) => setConfirm({ title: `Delete ${sel.length} ${cfg.plural.toLowerCase()}?`, message: 'Selected records will be permanently removed. Locked records (with dependent data) are skipped.', onConfirm: () => { let ok = 0, skip = 0; sel.forEach((r) => { try { removeEntity(cfg, r); ok++; } catch { skip++; } }); toast.success(`${ok} deleted${skip ? `, ${skip} skipped (locked)` : ''}`); } });
  const current = drawer && drawer.id ? ds.get(cfg.collection, drawer.id) : null;
  const currentRow = current && cfg.derive ? { ...current, ...cfg.derive(current) } : current;
  const canEditDel = cfg.allowEdit !== false; const canDel = cfg.allowDelete !== false;

  const rowActions = useCallback((r) => (
    <div className="flex items-center gap-0.5">
      <button className="icon-btn" title="View details" onClick={(e) => { e.stopPropagation(); open({ mode: 'view', id: r.id }); }}><Eye size={14} /></button>
      {(cfg.actions || []).filter((a) => (!a.show || a.show(r)) && can(a.group || g, a.perm || 'edit')).map((a) => { const Icon = a.icon; return a.to ? <Link key={a.key} to={a.to(r)} className="icon-btn text-primary-600" title={a.label}><Icon size={14} /></Link> : <button key={a.key} className={`icon-btn ${a.tone === 'danger' ? 'text-red-500' : 'text-primary-600'}`} title={a.label} onClick={(e) => { e.stopPropagation(); const doit = () => run(() => a.run(r), a.success); if (a.confirm) setConfirm({ title: a.label + '?', message: typeof a.confirm === 'function' ? a.confirm(r) : a.confirm, confirmLabel: a.label, danger: a.tone === 'danger', onConfirm: doit }); else doit(); }}><Icon size={14} /></button>; })}
      {canEditDel && can(g, 'edit') && (lock(r) ? <span className="icon-btn opacity-40 cursor-not-allowed" title={lock(r)}><Lock size={13} /></span> : <button className="icon-btn" title="Edit" onClick={(e) => { e.stopPropagation(); open({ mode: 'edit', id: r.id }); }}><Pencil size={14} /></button>)}
      {cfg.duplicate && can(g, 'create') && <button className="icon-btn" title="Duplicate" onClick={(e) => { e.stopPropagation(); const { id, ...rest } = r; open({ mode: 'add', initial: { ...rest, ...(cfg.duplicateReset || {}) } }); }}><Copy size={14} /></button>}
      {canDel && can(g, 'delete') && <button className="icon-btn hover:!text-red-600" title="Delete" onClick={(e) => { e.stopPropagation(); askDelete(r); }}><Trash2 size={14} /></button>}
    </div>
  ), [cfg, can, g]); // eslint-disable-line

  if (!can(g, 'view')) return <AccessDenied />;
  const actionsWidth = 70 + ((cfg.actions || []).length + (cfg.duplicate ? 1 : 0) + 2) * 26;
  const formId = 'entity-form';
  const formOpen = drawer && (drawer.mode === 'add' || drawer.mode === 'edit');
  return (
    <div>
      <PageHeader title={title || cfg.plural} description={description || cfg.description} icon={icon || cfg.icon}>
        {extraToolbar}
        {!hideAdd && cfg.allowAdd !== false && can(g, 'create') && <button className="btn-primary" onClick={() => open({ mode: 'add' })}><Plus size={14} />Add {cfg.title}</button>}
      </PageHeader>
      <DataTable
        columns={columns} data={data} loading={loading} exportName={cfg.plural} searchPlaceholder={`Search ${cfg.plural.toLowerCase()}…`}
        selectable={canDel && can(g, 'delete')} onBulkDelete={bulkDelete} rowActions={rowActions} actionsWidth={actionsWidth}
        onRowClick={(r) => open({ mode: 'view', id: r.id })} expand={expandOf(cfg)}
        emptyText={`No ${cfg.plural.toLowerCase()} yet`} emptyAction={!hideAdd && can(g, 'create') ? <button className="btn-primary mt-3" onClick={() => open({ mode: 'add' })}><Plus size={14} />Add {cfg.title}</button> : null}
        footerTotals={cfg.totals}
        filters={<>
          {statusField && <select className="input !w-40" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter"><option value="">All {cfg.statusLabel || 'statuses'}</option>{statusOptions.map((s) => <option key={s}>{s}</option>)}</select>}
          {dateField && <div className="flex items-center gap-1.5"><input type="date" className="input !w-[132px]" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" /><span className="text-slate-400 text-xs">to</span><input type="date" className="input !w-[132px]" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" /></div>}
          {(status || from || to) && <button className="btn-ghost" onClick={() => { setStatus(''); setFrom(''); setTo(''); }}>Clear</button>}
        </>}
      />
      <Drawer
        variant={cfg.modal ? 'modal' : 'drawer'} maxW={cfg.modalWidth}
        open={!!drawer} onClose={close}
        title={drawer ? (drawer.mode === 'add' ? `Add ${cfg.title}` : drawer.mode === 'edit' ? `Edit ${cfg.title}` : `${cfg.title} Details`) : ''}
        description={drawer ? (drawer.mode === 'view' ? cfg.description : 'Fields marked * are required') : ''}
        recordId={drawer && drawer.id}
        actions={drawer && drawer.mode === 'view' && currentRow && canEditDel && can(g, 'edit') && !lock(currentRow) ? <button className="btn-outline" onClick={() => open({ mode: 'edit', id: drawer.id })}><Pencil size={13} />Edit</button> : null}
        footer={formOpen ? (
          <div className="flex items-center justify-end gap-2"><button className="btn-outline" onClick={close}>Cancel</button>
            {drawer.mode === 'add' && cfg.saveAndAdd !== false && <button className="btn-outline" onClick={() => { anotherRef.current = true; document.getElementById(formId).requestSubmit(); }}>Save & Add Another</button>}
            <button className="btn-primary" onClick={() => { anotherRef.current = false; document.getElementById(formId).requestSubmit(); }}>Save</button></div>
        ) : null}
      >
        {drawer && formOpen && <EntityForm key={drawer.mode + (drawer.id || '') + JSON.stringify(drawer.initial || {}).length} cfg={cfg} mode={drawer.mode} existing={current} initial={{ ...(defaults || {}), ...(drawer.initial || {}) }} formId={formId} onClose={close} anotherRef={anotherRef} />}
        {drawer && drawer.mode === 'view' && (currentRow ? <EntityDetail cfg={cfg} row={currentRow} /> : <p className="text-sm text-slate-500">Record not found.</p>)}
      </Drawer>
      <ConfirmDialog open={!!confirm} {...(confirm || {})} danger={confirm ? confirm.danger !== false && !confirm.confirmLabel ? true : confirm.danger : false} confirmLabel={confirm?.confirmLabel || 'Delete'} onCancel={() => setConfirm(null)} onConfirm={() => { const c = confirm; setConfirm(null); c.onConfirm(); }} />
    </div>
  );
}

export function AccessDenied() {
  return <div className="card max-w-md mx-auto mt-16 p-8 text-center"><div className="w-12 h-12 mx-auto rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mb-3"><ShieldAlert size={22} /></div><h2 className="font-semibold text-navy-800">Access restricted</h2><p className="text-xs text-slate-500 mt-1">Your current role does not have permission to view this page. Switch role from the profile menu or update permissions in Settings. (Application-level demo permissions, not a security boundary.)</p></div>;
}
