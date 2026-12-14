import { cn } from '../../lib/format';
const RULES = [
  ['red', /^(rejected|cancel+ed|failed?|overdue|infected|contaminat|absent|lost|expired|out of stock|critical|major|terminated|debit|inactive|resigned|not verified|exceeds|blocked|dead|mortality|high$)/i],
  ['amber', /^(all reserved|partially|pending|draft|on hold|hold|open|in progress|inspection|new$|follow|quoted|medium|expiring|due|under observation|sent|half day|late|unpaid|conditional|moderate|minor|on leave|leave|casual leave|sick leave|earned leave|packed|awaiting|waiting|low stock|below min|reorder|initiated|ready for qc|unverified|review)/i],
  ['blue', /^(confirmed|dispatched|fully allocated|allocated|transferred|in transit|submitted|invoiced|scheduled|planned|ready for dispatch|mother plant|assigned|processing)/i],
  ['green', /^(ok$|in stock|available|sufficient|active|approved|completed?|paid|delivered|resolved|closed|healthy|pass|effective|valid|received|accepted|present|converted|negative|good|uniform|none|yes|low$|released|credit|saleable|ready|verified|done|fully paid|fully dispatched|effective)/i],
];
export const statusTone = (s) => { const v = String(s || '').trim(); for (const [t, re] of RULES) if (re.test(v)) return t; return 'slate'; };
const TONES = { green: 'bg-emerald-50 text-emerald-700 border-emerald-200', red: 'bg-red-50 text-red-700 border-red-200', amber: 'bg-amber-50 text-amber-700 border-amber-200', blue: 'bg-sky-50 text-sky-700 border-sky-200', slate: 'bg-slate-100 text-slate-600 border-slate-200', violet: 'bg-violet-50 text-violet-700 border-violet-200' };
export default function Badge({ children, tone, className }) {
  const t = tone || statusTone(children);
  return <span className={cn('badge', TONES[t], className)}><span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />{children}</span>;
}
