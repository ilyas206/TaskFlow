// One number with an icon. danger=true highlights warnings such as overdue tasks.
export default function StatCard({ label, value, icon: Icon, danger = false }) {
  return (
    <div className="rounded-3xl bg-card p-4 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <p className="min-w-0 text-xs font-medium text-muted sm:text-sm">{label}</p>
        <div
          className={`ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${
            danger ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-600'
          }`}
        >
          <Icon className="size-4 sm:size-5" />
        </div>
      </div>
      <p className={`mt-3 text-2xl font-bold sm:mt-4 sm:text-3xl ${danger ? 'text-red-600' : 'text-ink'}`}>
        {value}
      </p>
    </div>
  )
}