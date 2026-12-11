import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { buildSchema } from '../../services/validationService';
import { refOptions, saveEntity } from '../../lib/crud';
import Combobox from '../ui/Combobox';
import { dataService as ds } from '../../services/dataService';

function FieldInput({ f, control, register, errors, values, mode }) {
  const err = errors[f.name]; const disabled = f.readOnlyOnEdit && mode === 'edit';
  const common = { id: 'f_' + f.name, disabled, className: `input ${err ? 'input-error' : ''}` };
  let input;
  if (f.type === 'ref') input = <Controller name={f.name} control={control} render={({ field }) => <Combobox value={field.value || ''} onChange={field.onChange} options={refOptions(f, values)} placeholder={f.placeholder || `Select ${f.label.toLowerCase()}`} disabled={disabled} invalid={!!err} />} />;
  else if (f.type === 'select') input = <select {...common} {...register(f.name)}><option value="">Select…</option>{(typeof f.options === 'function' ? f.options(values) : f.options).map((o) => <option key={o} value={o}>{o}</option>)}</select>;
  else if (f.type === 'textarea') input = <textarea {...common} rows={f.rows || 3} placeholder={f.placeholder} {...register(f.name)} />;
  else if (f.type === 'checkbox') input = <label className="inline-flex items-center gap-2 h-8"><input type="checkbox" {...register(f.name)} /> <span className="text-xs">{f.label}</span></label>;
  else if (['number', 'money', 'percent'].includes(f.type)) input = <input {...common} type="number" step={f.step || (f.type === 'number' && !f.decimals ? 1 : 'any')} min={f.min} max={f.max} placeholder={f.placeholder} {...register(f.name, { valueAsNumber: true })} />;
  else if (f.type === 'date') input = <input {...common} type="date" {...register(f.name)} />;
  else input = <input {...common} type={f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : 'text'} placeholder={f.placeholder} {...register(f.name)} />;
  return (
    <div className={f.full || f.type === 'textarea' ? 'col-span-2' : 'col-span-2 sm:col-span-1'}>
      {f.type !== 'checkbox' && <label htmlFor={'f_' + f.name} className="label">{f.label}{f.required && <span className="text-red-500 ml-0.5">*</span>}</label>}
      {input}
      {f.help && !err && <p className="text-[11px] text-slate-400 mt-0.5">{f.help}</p>}
      {err && <p className="text-[11px] text-red-600 mt-0.5">{err.message}</p>}
    </div>
  );
}

export default function EntityForm({ cfg, mode, existing, initial, formId, onSaved, onClose, anotherRef }) {
  const fields = cfg.fields.filter((f) => !f.formHidden && !f.computed);
  const schema = useMemo(() => buildSchema(cfg.fields), [cfg]);
  const defaults = useMemo(() => {
    const d = {}; fields.forEach((f) => { d[f.name] = f.type === 'checkbox' ? false : ['number', 'money', 'percent'].includes(f.type) ? undefined : ''; if (f.default !== undefined) d[f.name] = typeof f.default === 'function' ? f.default() : f.default; });
    return { ...d, ...(cfg.defaults ? cfg.defaults() : {}), ...(initial || {}), ...(mode === 'edit' ? existing : {}) };
  }, [cfg, mode, existing, initial]); // eslint-disable-line
  const { register, handleSubmit, control, watch, setError, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: defaults });
  useEffect(() => { reset(defaults); }, [defaults]); // eslint-disable-line
  const values = watch();
  const sections = useMemo(() => { const m = new Map(); let cur = 'Details'; fields.forEach((f) => { const s = (cur = f.section || cur); if (!m.has(s)) m.set(s, []); m.get(s).push(f); }); return [...m.entries()]; }, [cfg]); // eslint-disable-line
  const run = () => handleSubmit((vals) => {
    const another = !!(anotherRef && anotherRef.current); if (anotherRef) anotherRef.current = false;
    try {
      const saved = saveEntity(cfg, mode, existing, vals);
      toast.success(`${cfg.title} ${mode === 'add' ? 'created' : 'updated'}${saved && saved.id ? ' – ' + saved.id : ''}`);
      if (another) { reset({ ...defaults, ...(cfg.defaults ? cfg.defaults() : {}) }); onSaved && onSaved(saved, true); } else { onSaved && onSaved(saved, false); onClose(); }
    } catch (e) { if (e.fields) Object.entries(e.fields).forEach(([k, m]) => setError(k, { message: m })); toast.error(e.message || 'Could not save'); }
  }, () => toast.error('Please fix the highlighted fields'));
  return (
    <form id={formId} onSubmit={run()} noValidate className="space-y-5">
      {mode === 'edit' && <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">Editing <span className="font-mono">{existing.id}</span></div>}
      {sections.map(([name, fs]) => (
        <section key={name}>
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2 pb-1 border-b border-slate-100">{name}</h3>
          <div className="grid grid-cols-2 gap-x-3 gap-y-3">{fs.map((f) => <FieldInput key={f.name} f={f} control={control} register={register} errors={errors} values={values} mode={mode} />)}</div>
        </section>
      ))}
    </form>
  );
}
