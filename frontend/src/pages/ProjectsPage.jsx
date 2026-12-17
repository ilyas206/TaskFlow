import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Play, Plus, Search, Square, UserStar } from 'lucide-react'
import { invalidateProjectData, projectKeys, projectsApi } from '../api/projects'
import ProjectForm from '../components/ProjectForm'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { formatDate } from '../lib/format'
import Loader from '../components/Loader'
import projectsImg from '../assets/projects_not_loaded.png'

export default function ProjectsPage() {
  const { isManager } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [showForm, setShowForm] = useState(false)
  const search = searchParams.get('search') ?? ''
  const statusFilter = searchParams.get('filter') ?? ''
  const [debouncedSearch, setDebouncedSearch] = useState(search)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)

    return () => window.clearTimeout(timeoutId)
  }, [search])

  const { data: projects, isPending, isError, refetch } = useQuery({
    queryKey: projectKeys.filteredList({ search: debouncedSearch, status: statusFilter }),
    queryFn: () => projectsApi.list({
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
    }),
  })

  const createMutation = useMutation({
    mutationFn: projectsApi.create,
    meta: { fieldErrors: true },
    onSuccess: () => {
      invalidateProjectData()
      setShowForm(false)
    },
  })

  const filteredProjects = projects ?? []
  const hasFilters = Boolean(search.trim() || statusFilter)

  function cancelCreate() {
    setShowForm(false)
    createMutation.reset()
  }

  function setStatusFilter(value) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set('filter', value)
      else next.delete('filter')
      return next
    })
  }

  function setProjectSearch(value) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set('search', value)
      else next.delete('search')
      return next
    }, { replace: true })
  }

  function clearFilters() {
    setDebouncedSearch('')
    setSearchParams({})
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-ink">Projets</h1>
          <p className="mt-1 text-sm lg:text-lg text-muted">
            {isManager ? 'Les projets que vous gérez' : 'Les projets auxquels vous participez'}
          </p>
        </div>

        {/* Only managers can create projects. The backend also rejects employees. */}
        {isManager && !showForm && (
          <button
            title='Nouveau projet'
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-2.5 py-2.5 text-sm font-semibold shadow-sm text-white hover:bg-brand-600"
          >
            <Plus size={18} />
            <span className='hidden lg:block'>Nouveau projet</span>
          </button>
        )}
      </div>

      {isManager && showForm && (
        <section className="rounded-2xl bg-card p-4 lg:p-8 shadow-sm">
          <h2 className="mb-6 text-base lg:text-lg font-semibold text-ink">Nouveau projet</h2>
          <ProjectForm
            onSubmit={(data) => createMutation.mutate(data)}
            onCancel={cancelCreate}
            isSubmitting={createMutation.isPending}
            error={createMutation.error}
          />
        </section>
      )}

      {isPending && (
        <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center">
          <Loader />
        </div>
      )}

      {isError && (
        <div className="flex flex-col items-center justify-center rounded-3xl bg-card p-10 shadow-sm">
          <img src={projectsImg} className="w-72 mb-5" />
          <button
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Réessayer
          </button>
        </div>
      )}

      {projects?.length === 0 && !hasFilters && !showForm && (
        <section className="rounded-3xl bg-card p-8 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-ink">Aucun projet pour le moment</h2>
          <p className="mt-2 text-sm text-muted">
            {isManager
              ? 'Créez votre premier projet pour commencer à organiser le travail de votre équipe.'
              : 'Demandez à votre responsable de vous ajouter à un projet pour accéder à ses tâches.'}
          </p>
          {isManager && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
            >
              <Plus size={16} aria-hidden="true" />
              Créer mon premier projet
            </button>
          )}
        </section>
      )}

      {(projects?.length > 0 || hasFilters) && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(event) => setProjectSearch(event.target.value)}
              placeholder="Rechercher un projet..."
              aria-label="Rechercher un projet"
              className="w-full rounded-xl border border-gray-200 bg-card py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500"
            />
          </label>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filtrer les projets par statut"
            className="rounded-xl border border-gray-200 bg-card px-3 py-2.5 text-sm outline-none focus:border-brand-500"
          >
            <option value="">Tous les statuts</option>
            <option value="planned">Planifiés</option>
            <option value="active">Actifs</option>
            <option value="completed">Terminés</option>
            <option value="archived">Archivés</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-600 hover:text-brand-700 sm:self-center"
            >
              Effacer les filtres
            </button>
          )}
        </div>
      )}

      {projects?.length === 0 && hasFilters && (
        <p className="rounded-2xl bg-card p-6 text-center text-sm text-muted">
          Aucun projet ne correspond à ces critères.
        </p>
      )}

      {filteredProjects.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-6 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  )
}

function ProjectCard({ project }) {
  const { isManager } = useAuth()
  return (
    <Link
      to={`/projets/${project.id}`}
      className="flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-sm transition hover:shadow-md sm:gap-2 sm:rounded-3xl sm:p-6"
    >
      <div className="flex min-w-0 items-start justify-between gap-2 sm:gap-3">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold text-ink sm:text-lg" title={project.name}>{project.name}</h2>
        <StatusBadge status={project.status} />
      </div>

      <div className="mt-auto flex flex-col gap-3 sm:gap-2 text-xs sm:flex-row sm:text-sm">

        <span title="Date de début du projet" className="flex items-center justify-center gap-2 min-w-0 w-full truncate rounded-lg bg-green-50 p-1.5 font-semibold text-green-700 sm:w-1/2">
          <Play size={13} aria-hidden="true" />
          <span className="truncate font-semibold">
              {formatDate(project.start_date)}
          </span>
        </span>

        <span title="Date de fin prévue du projet" className="flex items-center justify-center gap-2 min-w-0 w-full truncate rounded-lg bg-yellow-50 p-1.5 font-semibold text-yellow-700 sm:w-1/2">
          <Square size={13} aria-hidden="true" />
          <span className="truncate font-semibold">
              {formatDate(project.end_date)}
          </span>
        </span>
        
      </div>
      {
        !isManager && 
          <span title="Manager du projet" className="flex items-center justify-center gap-2 rounded-lg bg-brand-50 p-1.5 text-xs font-semibold text-brand-600 sm:text-sm">
            <UserStar size={13} aria-hidden="true" />
            <span className="truncate font-semibold">
              {project.manager?.name}
            </span>
          </span>
      }
    </Link>
  )
}