import { Link } from 'react-router-dom'
import ProgressBar from './ProgressBar'

// Counts tasks as not started, in progress, and done, with each share of the total
export default function TaskBreakdown({ tasks }) {
  const rows = [
    { key: 'not_started', label: 'Non commencées', count: tasks.not_started, className: 'bg-gray-300' },
    { key: 'in_progress', label: 'En cours', count: tasks.in_progress, className: 'bg-brand-500' },
    { key: 'done', label: 'Terminées', count: tasks.done, className: 'bg-green-500' },
  ]

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {rows.map(({ key, label, count, className }) => {
        const percent = tasks.total === 0 ? 0 : Math.round((count / tasks.total) * 100)

        const content = (
          <>
            <div className="py-2 flex justify-between gap-2 text-xs sm:text-sm">
              <span className="font-medium text-ink">{label}</span>
              <span className="shrink-0 text-ink">
                {count} · {percent}%  
              </span>
            </div>
            <ProgressBar value={percent} className={className} />
          </>
        )

        return key === 'in_progress' ? (
          <Link
            key={key}
            to="/taches?filter=in_progress"
            className="block rounded-lg transition hover:bg-brand-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            {content}
          </Link>
        ) : (
          <div key={key}>{content}</div>
        )
      })}
    </div>
  )
}