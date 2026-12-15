import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Eye, Search, SquareKanban } from 'lucide-react'
import { taskKeys, tasksApi } from '../api/tasks'
import TaskDetailModal from '../components/TaskDetailModal'
import Loader from '../components/Loader'
import { formatDate } from '../lib/format'
import { priorityLabels } from '../lib/labels'
import { useAuth } from '../context/AuthContext'

const INPUT = 'rounded-xl border border-gray-200 bg-card px-3 py-2.5 text-sm outline-none focus:border-brand-500'

export default function TasksPage() {
  const { isManager } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [openTask, setOpenTask] = useState(null)
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const selectedStatus = searchParams.get('filter') ?? ''

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)

    return () => window.clearTimeout(timeoutId)
  }, [search])

  const taskFilters = {
    search: debouncedSearch,
    priority: priorityFilter,
    status: selectedStatus,
  }

  const managedTasksQuery = useQuery({
    queryKey: taskKeys.filteredManaged(taskFilters),
    queryFn: () => tasksApi.listManaged({
      search: debouncedSearch || undefined,
      priority: priorityFilter || undefined,
      status: selectedStatus || undefined,
    }),
    enabled: isManager,
  })

  const myTasksQuery = useQuery({
    queryKey: taskKeys.filteredMine(taskFilters),
    queryFn: () => tasksApi.listMine({
      search: debouncedSearch || undefined,
      priority: priorityFilter || undefined,
      status: selectedStatus || undefined,
    }),
    enabled: !isManager,
  })

  const activeTasksQuery = isManager ? managedTasksQuery : myTasksQuery
  const isPending = activeTasksQuery.isPending
  const isError = activeTasksQuery.isError
  const tasks = activeTasksQuery.data ?? []

  const visibleTasks = tasks

  function setStatusFilter(value) {
    setSearchParams(value ? { filter: value } : {})
  }

  function clearFilters() {
    setSearch('')
    setDebouncedSearch('')
    setPriorityFilter('')
    setStatusFilter('')
  }

  const hasFilters = Boolean(search || priorityFilter || selectedStatus)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold text-ink lg:text-3xl">Tâches</h1>
        {/* 
          subtitle should be more meaningful
          Manager : 
          1 - Toutes les tâches de vos projets
          2 - Tâches en retard
          Employee : 
          1 - Tâches en cours
          2 - Tâches en retard
        */}
        <p className="mt-1 text-sm text-muted lg:text-lg">
          {isManager ? 'Toutes les tâches de vos projets' : 'Les tâches qui vous sont assignées'}
        </p>
      </header>

      {isPending && <div className="flex min-h-72 items-center justify-center"><Loader /></div>}

      {isError && (
        <div role="alert" className="rounded-3xl bg-card p-8 text-center shadow-sm">
          <p className="text-sm text-muted">Impossible de charger les tâches.</p>
          <button
            type="button"
            onClick={() => {
              activeTasksQuery.refetch()
            }}
            className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Réessayer
          </button>
        </div>
      )}

      {!isPending && !isError && (
        <>
          <section aria-label="Filtres des tâches" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <label className="relative">
              <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher une tâche ou un projet..."
                aria-label="Rechercher une tâche ou un projet"
                className={`${INPUT} w-full pl-9`}
              />
            </label>
            <select
              aria-label="Filtrer par priorité"
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.target.value)}
              className={INPUT}
            >
              <option value="">Toutes les priorités</option>
              {Object.entries(priorityLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <select
              aria-label="Filtrer par état"
              value={selectedStatus}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={INPUT}
            >
              <option value="">Tous les états</option>
              <option value="in_progress">En cours</option>
              <option value="overdue">En retard</option>
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-left text-xs font-semibold text-brand-600 hover:text-brand-700 sm:col-span-3"
              >
                Effacer les filtres
              </button>
            )}
          </section>

          <p className="text-sm text-muted" aria-live="polite">
            {visibleTasks.length} tâche{visibleTasks.length === 1 ? '' : 's'}
          </p>

          {visibleTasks.length === 0 ? (
            <p className="rounded-3xl bg-card p-8 text-center text-sm text-muted shadow-sm">
              {tasks.length === 0 ? 'Aucune tâche à afficher.' : 'Aucune tâche ne correspond à ces critères.'}
            </p>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {visibleTasks.map((task) => (
                <li key={task.id} className="flex min-w-0 items-start justify-between gap-3 rounded-2xl bg-card p-4 shadow-sm">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => setOpenTask({ id: task.id, projectId: task.project_id })}
                      className="block max-w-full truncate text-left font-semibold text-ink hover:text-brand-600"
                    >
                      {task.title}
                    </button>
                    <Link
                      to={`/projets/${task.project_id}`}
                      className="mt-1 inline-block max-w-full truncate text-xs text-muted hover:text-brand-600"
                    >
                      {task.project?.name ?? 'Projet'}
                    </Link>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {task.board_column?.name && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-xs text-brand-700">
                          <SquareKanban size={13} aria-hidden="true" />
                          {task.board_column.name}
                        </span>
                      )}
                      {task.due_date && (
                        <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs ${task.is_overdue ? 'bg-red-50 text-red-700' : 'bg-surface text-muted'}`}>
                          <CalendarDays size={13} aria-hidden="true" />
                          {formatDate(task.due_date)}
                          {task.is_overdue && ' · En retard'}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenTask({ id: task.id, projectId: task.project_id })}
                    aria-label={`Ouvrir les détails de ${task.title}`}
                    className="shrink-0 rounded-lg p-2 text-muted hover:bg-brand-50 hover:text-brand-600"
                  >
                    <Eye size={17} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {openTask && (
        <TaskDetailModal
          taskId={openTask.id}
          projectId={openTask.projectId}
          onClose={() => setOpenTask(null)}
        />
      )}
    </div>
  )
}
