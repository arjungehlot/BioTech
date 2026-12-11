import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import Badge from '../components/ui/Badge';
import { notificationService } from '../services/notificationService';
import { useDb } from '../context/hooks';

export default function Notifications() {
  const v = useDb(); const all = useMemo(() => notificationService.build(), [v]); // eslint-disable-line
  const [type, setType] = useState(''); const [pri, setPri] = useState(''); const types = [...new Set(all.map((n) => n.type))];
  const list = all.filter((n) => (!type || n.type === type) && (!pri || n.priority === pri));
  return (
    <div>
      <PageHeader title="Notification Center" description="Alerts are generated live from application records." icon={Bell}><button className="btn-outline" onClick={() => notificationService.markRead(all.map((n) => n.id))}><CheckCheck size={13} />Mark all read</button></PageHeader>
      <div className="flex flex-wrap gap-1.5 mb-3"><button className={`badge ${!type ? 'bg-navy-800 text-white border-navy-800' : 'bg-white text-slate-600 border-slate-200'}`} onClick={() => setType('')}>All ({all.length})</button>{types.map((t) => <button key={t} className={`badge ${type === t ? 'bg-navy-800 text-white border-navy-800' : 'bg-white text-slate-600 border-slate-200'}`} onClick={() => setType(t)}>{t} ({all.filter((n) => n.type === t).length})</button>)}
        <select className="input !w-32 !h-6 !text-xs ml-auto" value={pri} onChange={(e) => setPri(e.target.value)}><option value="">All priorities</option><option>High</option><option>Medium</option></select></div>
      <div className="card divide-y divide-slate-100">
        {list.length === 0 && <p className="p-8 text-center text-sm text-slate-400">No notifications.</p>}
        {list.map((n) => <Link key={n.id} to={n.link} onClick={() => notificationService.markRead([n.id])} className={`flex items-start gap-3 px-4 py-2.5 hover:bg-slate-50 ${n.read ? 'opacity-60' : ''}`}><span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.priority === 'High' ? 'bg-red-500' : 'bg-amber-400'}`} /><div className="flex-1 min-w-0"><p className="text-[13px] font-medium text-slate-800">{n.title}</p><p className="text-xs text-slate-500">{n.detail}</p></div><Badge tone={n.priority === 'High' ? 'red' : 'amber'}>{n.priority}</Badge><span className="text-[11px] text-slate-400 w-36 text-right hidden sm:block">{n.type}</span></Link>)}
      </div>
    </div>
  );
}
