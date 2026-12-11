import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bell, BellRing, CalendarClock, CheckCheck, ChevronRight, ClipboardCheck, FileWarning, FlaskConical, IndianRupee, Leaf, MessageSquareWarning, PackageMinus, ShoppingBag, Truck, Wrench } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import { notificationService } from '../services/notificationService';
import { useDb } from '../context/hooks';
import { cn } from '../lib/format';

const ICON = { 'Low Stock': PackageMinus, 'Production Delays': FlaskConical, 'Outstanding Payments': IndianRupee, 'Pending QC': ClipboardCheck, 'Pending Orders': ShoppingBag, 'Pending Dispatches': Truck, 'Expiring Materials': CalendarClock, 'Document Expiry': FileWarning, 'Equipment Calibration Due': Wrench, 'Farmer Complaints': MessageSquareWarning, 'Hardening Activities Due': Leaf };
const PRI = {
  High: { tile: 'bg-red-50 text-red-600', badge: 'bg-red-50 text-red-700 border-red-200', bar: 'bg-red-500' },
  Medium: { tile: 'bg-amber-50 text-amber-600', badge: 'bg-amber-50 text-amber-700 border-amber-200', bar: 'bg-amber-400' },
};
const Stat = ({ icon: Icon, label, value, tone, active, onClick }) => (
  <button onClick={onClick} className={cn('card px-3 py-2.5 flex items-center gap-3 text-left transition hover:shadow-lift', active && 'ring-2 ring-primary-500 border-primary-300')}>
    <span className={cn('w-9 h-9 rounded-xl grid place-items-center shrink-0', tone)}><Icon size={17} /></span>
    <span className="leading-tight"><span className="block text-[20px] font-bold text-navy-800">{value}</span><span className="block text-[11px] text-slate-500">{label}</span></span>
  </button>
);

export default function Notifications() {
  const v = useDb(); const all = useMemo(() => notificationService.build(), [v]); // eslint-disable-line
  const [type, setType] = useState(''); const [pri, setPri] = useState(''); const [unreadOnly, setUnreadOnly] = useState(false);
  const types = [...new Set(all.map((n) => n.type))];
  const list = all.filter((n) => (!type || n.type === type) && (!pri || n.priority === pri) && (!unreadOnly || !n.read));
  const unread = all.filter((n) => !n.read).length; const high = all.filter((n) => n.priority === 'High').length; const med = all.filter((n) => n.priority === 'Medium').length;
  return (
    <div className="space-y-3">
      <PageHeader title="Notification Center" description="Alerts are generated live from application records." icon={Bell}>
        <button className="btn-outline" onClick={() => notificationService.markRead(all.map((n) => n.id))}><CheckCheck size={13} />Mark all read</button>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <Stat icon={Bell} label="Total alerts" value={all.length} tone="bg-primary-50 text-primary-600" active={!pri && !unreadOnly} onClick={() => { setPri(''); setUnreadOnly(false); }} />
        <Stat icon={BellRing} label="Unread" value={unread} tone="bg-sky-50 text-sky-600" active={unreadOnly} onClick={() => { setUnreadOnly(!unreadOnly); setPri(''); }} />
        <Stat icon={AlertTriangle} label="High priority" value={high} tone="bg-red-50 text-red-600" active={pri === 'High'} onClick={() => { setPri(pri === 'High' ? '' : 'High'); setUnreadOnly(false); }} />
        <Stat icon={CalendarClock} label="Medium priority" value={med} tone="bg-amber-50 text-amber-600" active={pri === 'Medium'} onClick={() => { setPri(pri === 'Medium' ? '' : 'Medium'); setUnreadOnly(false); }} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button className={cn('shrink-0 px-3 h-7 rounded-full text-[11.5px] font-medium border transition', !type ? 'bg-navy-800 border-navy-800 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50')} onClick={() => setType('')}>All <span className="opacity-70">{all.length}</span></button>
        {types.map((t) => { const Icon = ICON[t] || AlertTriangle; return (
          <button key={t} onClick={() => setType(type === t ? '' : t)} className={cn('shrink-0 inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full text-[11.5px] font-medium border transition', type === t ? 'bg-navy-800 border-navy-800 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50')}>
            <Icon size={12} />{t} <span className="opacity-70">{all.filter((n) => n.type === t).length}</span>
          </button>
        ); })}
      </div>

      {list.length === 0 ? (
        <div className="card py-14 text-center"><span className="mx-auto mb-2 w-12 h-12 rounded-full bg-primary-50 text-primary-600 grid place-items-center"><CheckCheck size={22} /></span><p className="text-sm font-medium text-slate-700">You're all caught up</p><p className="text-xs text-slate-400">No notifications match this filter.</p></div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
          {list.map((n) => {
            const Icon = ICON[n.type] || AlertTriangle; const p = PRI[n.priority] || PRI.Medium;
            return (
              <Link key={n.id} to={n.link} onClick={() => notificationService.markRead([n.id])} className={cn('group card relative overflow-hidden flex items-center gap-3 pl-4 pr-3 py-2.5 hover:shadow-lift hover:border-primary-200 transition', n.read && 'opacity-60')}>
                <span className={cn('absolute left-0 top-0 bottom-0 w-1', p.bar)} />
                <span className={cn('w-9 h-9 rounded-xl grid place-items-center shrink-0', p.tile)}><Icon size={16} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5"><span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 truncate">{n.type}</span>{!n.read && <span className="w-1.5 h-1.5 rounded-full bg-primary-500 shrink-0" />}</div>
                  <p className="text-[13px] font-semibold text-slate-800 leading-snug truncate">{n.title}</p>
                  <p className="text-[11.5px] text-slate-500 truncate">{n.detail}</p>
                </div>
                <span className={cn('badge shrink-0', p.badge)}>{n.priority}</span>
                <ChevronRight size={15} className="text-slate-300 group-hover:text-primary-500 group-hover:translate-x-0.5 transition shrink-0" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
