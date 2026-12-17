import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { taskKeys, tasksApi } from '../api/tasks'
import Loader from '../components/Loader'
import { priorityLabels } from '../lib/labels'
import { useAuth } from '../context/AuthContext'
import TaskEntity from '../components/TaskEntity'

const INPUT = 'rounded-xl border border-gray-200 bg-card px-3 py-2.5 text-sm outline-none focus:border-brand-500'
const statusLabels = {
  not_started: 'Non commencées',
  in_progress: 'En cours',
  done: 'Terminées',
  overdue: 'En retard',
}

export default function TasksPage() {
  const { isManager } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const priorityFilter = searchParams.get('priority') ?? ''
  const selectedStatus = searchParams.get('filter') ?? ''
  const [debouncedSearch, setDebouncedSearch] = useState(search)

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

  function updateSearchParam(key, value, replace = false) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    }, { replace })
  }

  function clearFilters() {
    setDebouncedSearch('')
    setSearchParams({})
  }

  const hasFilters = Boolean(search || priorityFilter || selectedStatus)
  const hasNoTasksWithoutFilters = tasks.length === 0 && !hasFilters
  const emptyResultsMessage = hasNoTasksWithoutFilters
    ? 'Aucune tâche à afficher pour le moment.'
    : statusLabels[selectedStatus]
      ? `Aucune tâche ${statusLabels[selectedStatus].toLowerCase()} ne correspond à ces critères.`
      : 'Aucune tâche ne correspond à ces critères.'

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold text-ink lg:text-3xl">Tâches</h1>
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
                onChange={(event) => updateSearchParam('search', event.target.value, true)}
                placeholder="Rechercher une tâche ou un projet..."
                aria-label="Rechercher une tâche ou un projet"
                className={`${INPUT} w-full pl-9`}
              />
            </label>
            <select
              aria-label="Filtrer par priorité"
              value={priorityFilter}
              onChange={(event) => updateSearchParam('priority', event.target.value)}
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
              onChange={(event) => updateSearchParam('filter', event.target.value)}
              className={INPUT}
            >
              <option value="">Tous les états</option>
              <option value="not_started">Non commencées</option>
              <option value="in_progress">En cours</option>
              <option value="done">Terminées</option>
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
            <section className="rounded-3xl bg-card p-8 text-center shadow-sm">
              <h2 className="text-base font-semibold text-ink">
                {emptyResultsMessage}
              </h2>
              <p className="mt-2 text-sm text-muted">
                {hasNoTasksWithoutFilters
                  ? isManager
                    ? 'Ouvrez un projet pour créer ses premières tâches.'
                    : 'Consultez vos projets ou demandez à votre responsable de vous assigner une tâche.'
                  : 'Essayez d’effacer ou de modifier vos filtres.'}
              </p>
              {hasNoTasksWithoutFilters ? (
                <Link
                  to="/projets"
                  className="mt-4 inline-flex rounded-xl bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-100"
                >
                  Voir les projets
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 rounded-xl bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-100"
                >
                  Effacer les filtres
                </button>
              )}
            </section>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {visibleTasks.map(task => <TaskEntity key={task.id} task={task}/>)}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
