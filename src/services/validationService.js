import { z } from 'zod';
export const MOBILE_RE = /^(\+91[\s-]?)?[6-9]\d{9}$/;
export class ValidationError extends Error { constructor(msg, fields) { super(msg); this.fields = fields; } }
export const fail = (msg, fields) => { throw new ValidationError(msg, fields); };
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

// Build a zod schema from a list of entity field definitions.
export function buildSchema(fields) {
  const shape = {};
  fields.filter((f) => !f.formHidden && !f.computed).forEach((f) => {
    let s;
    const req = !!f.required;
    const reqMsg = `${f.label} is required`;
    switch (f.type) {
      case 'number': case 'money': case 'percent': {
        let n = z.number({ invalid_type_error: `${f.label} must be a number`, required_error: reqMsg });
        if (f.min != null) n = n.min(f.min, `${f.label} must be ≥ ${f.min}`);
        if (f.max != null) n = n.max(f.max, `${f.label} must be ≤ ${f.max}`);
        if (f.int) n = n.int(`${f.label} must be a whole number`);
        s = z.preprocess((v) => (v === '' || v == null || Number.isNaN(v) ? undefined : Number(v)), req ? n : n.optional());
        break;
      }
      case 'email': s = req ? z.string().min(1, reqMsg).email('Enter a valid email') : z.string().email('Enter a valid email').or(z.literal('')).optional(); break;
      case 'tel': s = req ? z.string().min(1, reqMsg).regex(MOBILE_RE, 'Enter a valid 10-digit Indian mobile number') : z.string().regex(MOBILE_RE, 'Enter a valid 10-digit Indian mobile number').or(z.literal('')).optional(); break;
      case 'date': s = req ? z.string().min(1, reqMsg).regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date') : z.string().optional(); break;
      default: s = req ? z.string({ required_error: reqMsg }).trim().min(1, reqMsg) : z.string().optional();
    }
    shape[f.name] = s;
  });
  return z.object(shape).passthrough();
}
