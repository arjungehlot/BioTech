import { Fragment, useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { buildSchema } from '../../services/validationService';
import { refOptions, saveEntity } from '../../lib/crud';
import Combobox from '../ui/Combobox';
import LineItems from './LineItems';
import { dataService as ds } from '../../services/dataService';

function FieldInput({ f, control, register, errors, values, mode, span2, four }) {
  const err = errors[f.name]; const disabled = f.readOnlyOnEdit && mode === 'edit';
  const common = { id: 'f_' + f.name, disabled, className: `input ${err ? 'input-error' : ''}` };
  let input;
  if (f.type === 'ref') input = <Controller name={f.name} control={control} render={({ field }) => <Combobox value={field.value || ''} onChange={field.onChange} options={refOptions(f, values)} placeholder={f.placeholder || `Select ${f.label.toLowerCase()}`} disabled={disabled} invalid={!!err} />} />;
  else if (f.type === 'select') input = <select {...common} {...register(f.name)}><option value="">Select…</option>{(typeof f.options === 'function' ? f.options(values) : f.options).map((o) => <option key={o} value={o}>{o}</option>)}</select>;
  else if (f.type === 'textarea') input = <textarea {...common} rows={f.rows || 2} placeholder={f.placeholder} {...register(f.name)} />;
  else if (f.type === 'checkbox') input = <label className="inline-flex items-center gap-2 h-8"><input type="checkbox" {...register(f.name)} /> <span className="text-xs">{f.label}</span></label>;
  else if (['number', 'money', 'percent'].includes(f.type)) input = <input {...common} type="number" step={f.step || (f.type === 'number' && !f.decimals ? 1 : 'any')} min={f.min} max={f.max} placeholder={f.placeholder} {...register(f.name, { valueAsNumber: true })} />;
  else if (f.type === 'date') input = <input {...common} type="date" {...register(f.name)} />;
  else input = <input {...common} type={f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : 'text'} placeholder={f.placeholder} {...register(f.name)} />;
  return (
    <div className={four ? (f.full || f.type === 'textarea' ? 'col-span-2 md:col-span-4' : f.colSpan ? `col-span-2 ${{ 2: 'md:col-span-2', 3: 'md:col-span-3' }[f.colSpan]}` : 'col-span-2 md:col-span-1') : span2 || f.full || f.type === 'textarea' ? 'col-span-2' : 'col-span-2 sm:col-span-1'}>
      {f.type !== 'checkbox' && <label htmlFor={'f_' + f.name} className="label">{f.label}{f.required && <span className="text-red-500 ml-0.5">*</span>}</label>}
      {input}
      {f.help && !err && <p className="text-[11px] text-slate-400 mt-0.5">{f.help}</p>}
      {err && <p className="text-[11px] text-red-600 mt-0.5">{err.message}</p>}
    </div>
  );
}

// Pack fields so rows are never left half-empty: short fields first (paired), wide fields last;
// if the short count is odd, the first (primary) field spans the full row.
const isWide = (f) => f.full || f.type === 'textarea';
function layout(fs) {
  const short = fs.filter((f) => !isWide(f)); const wide = fs.filter(isWide);
  const odd = short.length % 2 === 1;
  return [...short.map((f, i) => ({ f, span2: odd && i === 0 })), ...wide.map((f) => ({ f, span2: true }))];
}

export default function EntityForm({ cfg, mode, existing, initial, formId, onSaved, onClose, anotherRef }) {
  const fields = cfg.fields.filter((f) => !f.formHidden && !f.computed);
  const schema = useMemo(() => buildSchema(cfg.fields), [cfg]);
  const defaults = useMemo(() => {
    const d = {}; fields.forEach((f) => { d[f.name] = f.type === 'checkbox' ? false : ['number', 'money', 'percent'].includes(f.type) ? undefined : ''; if (f.default !== undefined) d[f.name] = typeof f.default === 'function' ? f.default() : f.default; });
    return { ...d, ...(cfg.defaults ? cfg.defaults() : {}), ...(initial || {}), ...(mode === 'edit' ? existing : {}) };
  }, [cfg, mode, existing, initial]); // eslint-disable-line
  const { register, handleSubmit, control, watch, setValue, setError, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: defaults });
  useEffect(() => { reset(defaults); }, [defaults]); // eslint-disable-line
  const values = watch();
  useEffect(() => { // cfg.autoFill: re-suggest dependent fields when the key fields change (add mode only)
    if (!cfg.autoFill || mode !== 'add') return;
    const patch = cfg.autoFill(values, existing) || {};
    Object.entries(patch).forEach(([k, v]) => { if (values[k] !== v) setValue(k, v, { shouldValidate: false }); });
  }, (cfg.autoFillKeys || ['orderId', 'allocationId']).map((k) => values[k])); // eslint-disable-line
  const li = cfg.lineItems; const [items, setItems] = useState(() => (li ? ((existing && li.fromLegacy ? li.fromLegacy(existing) : (initial && initial.items) || []).length ? (existing ? li.fromLegacy(existing) : initial.items).map((i) => ({ ...i })) : [li.blank()]) : [])); const [itemsErr, setItemsErr] = useState('');
  useEffect(() => { if (li) { const base = mode === 'edit' && existing ? li.fromLegacy(existing) : (initial && initial.items) || []; setItems(base.length ? base.map((i) => ({ ...i })) : [li.blank()]); setItemsErr(''); } }, [existing, mode, initial]); // eslint-disable-line
  const sections = useMemo(() => { const m = new Map(); let cur = 'Details'; fields.forEach((f) => { const s = (cur = f.section || cur); if (!m.has(s)) m.set(s, []); m.get(s).push(f); }); return [...m.entries()]; }, [cfg]); // eslint-disable-line
  const run = () => handleSubmit((vals) => {
    const another = !!(anotherRef && anotherRef.current); if (anotherRef) anotherRef.current = false;
    try {
      const saved = saveEntity(cfg, mode, existing, li ? { ...vals, [li.key]: items } : vals);
      toast.success(`${cfg.title} ${mode === 'add' ? 'created' : 'updated'}${saved && saved.id ? ' – ' + saved.id : ''}`);
      if (another) { reset({ ...defaults, ...(cfg.defaults ? cfg.defaults() : {}) }); if (li) setItems([li.blank()]); onSaved && onSaved(saved, true); } else { onSaved && onSaved(saved, false); onClose(); }
    } catch (e) { if (li && /^(Item \d|Add at least one)/.test(e.message || '')) setItemsErr(e.message); if (e.fields) Object.entries(e.fields).forEach(([k, m]) => setError(k, { message: m })); toast.error(e.message || 'Could not save'); }
  }, () => toast.error('Please fix the highlighted fields'));
  return (
    <form id={formId} onSubmit={run()} noValidate className={cfg.modal ? "space-y-2" : "space-y-3"}>
      {mode === 'edit' && <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">Editing <span className="font-mono">{existing.id}</span></div>}
      {sections.map(([name, fs]) => (
        <Fragment key={name}>
        <section className={`rounded-xl border border-slate-200 bg-white ${cfg.modal ? "p-2.5" : "p-3.5"} shadow-[0_1px_2px_rgba(16,24,40,.03)]`}>
          <h3 className={`flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-wider text-primary-700 ${cfg.modal ? "mb-1.5" : "mb-2.5"}`}><span className="w-1 h-3 rounded-full bg-primary-500" />{name}</h3>
          <div className={`grid grid-cols-2 gap-x-3 gap-y-2.5 ${cfg.formCols === 4 ? 'md:grid-cols-4' : ''}`}>{(cfg.formCols === 4 ? fs.map((f) => ({ f, span2: false })) : layout(fs)).map(({ f, span2 }) => <FieldInput key={f.name} f={f} span2={span2} four={cfg.formCols === 4} control={control} register={register} errors={errors} values={values} mode={mode} />)}</div>
        </section>
        {cfg.formInfo && cfg.formInfoAfter === name && <cfg.formInfo values={values} existing={existing} setValue={setValue} />}
        {li && li.after === name && <LineItems cfg={cfg} items={items} setItems={(v) => { setItems(v); setItemsErr(''); }} error={itemsErr} />}
        </Fragment>
      ))}
    </form>
  );
}
