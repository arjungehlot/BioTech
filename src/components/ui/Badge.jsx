import { cn } from '../../lib/format';
const GREEN = /^(active|approved|completed|complete|paid|delivered|resolved|closed|healthy|pass|effective|valid|received|accepted|present|passed|converted|scheduled|negative|good|uniform|none|yes|low|released|credit|saleable|ready)/i;
const RED = /^(rejected|cancelled|failed|fail|overdue|infected|positive|absent|lost|expired|high|critical|major|terminated|debit|inactive|resigned|not verified)/i;
const AMBER = /^(pending|draft|on hold|open|in progress|inspection in progress|partially|new|follow|quoted|medium|expiring|under observation|planned|sent|half day|late|unpaid|conditional|moderate|minor|on leave|leave|packed|awaiting)/i;
const BLUE = /^(confirmed|dispatched|fully allocated|allocated|transferred|in transit|submitted|mother|received)/i;
export const statusTone = (s) => { const v = String(s || ''); if (/^partially (approved|received|allocated|dispatched|paid)/i.test(v)) return 'amber'; if (RED.test(v)) return 'red'; if (BLUE.test(v) && !/^received/i.test(v)) return 'blue'; if (GREEN.test(v)) return 'green'; if (AMBER.test(v)) return 'amber'; return 'slate'; };
const TONES = { green: 'bg-emerald-50 text-emerald-700 border-emerald-200', red: 'bg-red-50 text-red-700 border-red-200', amber: 'bg-amber-50 text-amber-700 border-amber-200', blue: 'bg-sky-50 text-sky-700 border-sky-200', slate: 'bg-slate-100 text-slate-600 border-slate-200', violet: 'bg-violet-50 text-violet-700 border-violet-200' };
export default function Badge({ children, tone, className }) {
  const t = tone || statusTone(children);
  return <span className={cn('badge', TONES[t], className)}><span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />{children}</span>;
}
