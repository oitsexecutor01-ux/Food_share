export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accentClass = 'bg-emerald-50 text-emerald-600',
}) {
  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 sm:text-sm">{title}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:mt-2 sm:text-3xl">
            {value}
          </p>
        </div>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 sm:h-12 sm:w-12 ${accentClass}`}
        >
          <Icon className="h-4 w-4 sm:h-6 sm:w-6" />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 text-xs">
        {subtitle && <span className="text-slate-500">{subtitle}</span>}
        {trend && (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}
