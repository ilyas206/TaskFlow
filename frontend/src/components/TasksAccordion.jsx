import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, ListChecks } from 'lucide-react'
import { projectKeys, projectsApi } from '../api/projects'

// Sidebar item "Tâches": expands to show the projects the user manages or belongs to
export default function TasksAccordion({ mobile = false }) {
  const location = useLocation()
  const isTaskBoard = location.pathname.startsWith('/taches')
  // Open automatically when the user is already on a board page
  const [open, setOpen] = useState(() => !mobile && isTaskBoard)

  // Same cache key as the projects page, so no extra request is made
  const { data: projects, isPending } = useQuery({
    queryKey: projectKeys.list,
    queryFn: projectsApi.list,
  })

  return (
    <div className={mobile ? 'relative flex flex-1 justify-center' : 'flex flex-col gap-1'}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Tâches"
        title="Tâches"
        className={
          mobile
            ? `flex w-full flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10px] font-medium transition ${
                isTaskBoard ? 'bg-brand-50 text-brand-600' : 'text-muted hover:bg-surface hover:text-ink'
              }`
            : 'flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-surface hover:text-ink'
        }
      >
        <span className={mobile ? 'flex flex-col items-center gap-1' : 'flex items-center gap-3'}>
          <ListChecks size={mobile ? 20 : 18} aria-hidden="true" />
          {mobile ? (
            <span className="flex items-center justify-center gap-1">
              <span className="text-[9px] leading-none">Tâches</span>
              <ChevronUp
                size={12}
                aria-hidden="true"
                className={`transition ${open ? 'rotate-180' : ''}`}
              />
            </span>
          ) : 'Tâches'}
        </span>
        {!mobile && <ChevronDown size={16} className={`transition ${open ? 'rotate-180' : ''}`} />}
      </button>

      {open && (
        <div
          className={
            mobile
              ? 'absolute bottom-full left-1/2 z-50 mb-3 max-h-[60vh] w-56 -translate-x-1/2 overflow-y-auto rounded-2xl border border-surface bg-card p-2 shadow-xl'
              : 'flex flex-col gap-1 pl-3'
          }
        >
          {isPending && <p className="px-2 py-1.5 text-xs text-brand-500">Un instant, s'il vous plaît....</p>}
          {projects?.length === 0 && <p className="px-2 py-1.5 text-xs text-muted">Aucun projet.</p>}

          {projects?.map((project) => (
            <NavLink
              key={project.id}
              to={`/taches/${project.id}`}
              title={project.name}
              className={({ isActive }) =>
                `truncate rounded-lg px-2.5 py-2 text-xs transition ${
                  isActive
                    ? 'bg-brand-50 font-medium text-brand-600'
                    : 'text-muted hover:bg-surface hover:text-ink'
                }`
              }
            >
              {project.name}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  )
}