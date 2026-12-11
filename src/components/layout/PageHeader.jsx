export default function PageHeader({ title, description, children, icon: Icon }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
      <div className="flex items-center gap-2.5 min-w-0">
        {Icon && <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center"><Icon size={16} /></div>}
        <div className="min-w-0"><h1 className="text-[17px] font-semibold text-navy-800 leading-tight truncate">{title}</h1>{description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}</div>
      </div>
      <div className="flex items-center gap-2 flex-wrap">{children}</div>
    </div>
  );
}
