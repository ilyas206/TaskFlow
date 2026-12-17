import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Clock, FolderKanban, ListChecks } from 'lucide-react'
import { dashboardApi, dashboardKeys } from '../api/dashboard'
import ProgressBar from '../components/ProgressBar'
import StatCard from '../components/StatCard'
import TaskBreakdown from '../components/TaskBreakdown'
import { useAuth } from '../context/AuthContext'
import Loader from '../components/Loader'
import StatusBadge from '../components/StatusBadge'
import dashboardImg from '../assets/dashboard_not_loaded.png'

export default function DashboardPage() {
  const { user, isManager } = useAuth()
  const greeting = new Date().getHours() >= 15 ? 'Bonsoir' : 'Bonjour'

  return (
    <div className="flex min-h-[calc(100vh-3rem)] flex-1 flex-col gap-4 sm:gap-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-ink">{greeting}, {user?.name}</h1>
        <p className="mt-1 text-sm lg:text-lg text-muted">
          {isManager ? "Vue d'ensemble de vos projets" : 'Vos tâches et votre progression'}
        </p>
      </div>

      {/* The role decides which endpoint is called. The backend enforces the same rule. */}
      {isManager ? <ManagerDashboard /> : <EmployeeDashboard />}
    </div>
  )
}

// Shown while loading, or when the request fails
function QueryState({ isError, onRetry }) {
  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl bg-card p-10 shadow-sm">
        <img src={dashboardImg} className="w-72 mb-5" />
        <button
          onClick={onRetry}
          className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Réessayer
        </button>
      </div>
    )
  }

  return <div className="flex flex-1 items-center justify-center">
    <Loader />
  </div>
}

function ManagerDashboard() {
  const query = useQuery({
    queryKey: dashboardKeys.manager,
    queryFn: dashboardApi.manager,
  })

  // No data yet: show loading or the error state
  if (!query.data) {
    return <QueryState isError={query.isError} onRetry={query.refetch} />
  }

  const { projects, tasks } = query.data

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
        <StatCard label="Projets" value={projects.total} icon={FolderKanban} to="/projets" />
        <StatCard label="Projets actifs" value={projects.active} icon={CheckCircle2} to="/projets?filter=active" />
        <StatCard label="Tâches" value={tasks.total} icon={ListChecks} to="/taches" />
        <StatCard label="Tâches en retard" value={tasks.overdue} icon={AlertTriangle} danger to="/taches?filter=overdue" />
      </div>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-3">
        <section className="rounded-3xl bg-card p-4 shadow-sm sm:p-6">
          <h2 className="text-base font-semibold text-ink sm:text-lg">Avancement global</h2>
          <p className="mt-3 text-3xl font-bold text-ink sm:mt-4 sm:text-4xl">{tasks.progress}%</p>
          <p className="mt-1 text-xs lg:text-base text-muted">des tâches sont terminées</p>
          <div className="mt-4 sm:mt-6">
            <ProgressBar value={tasks.progress} label="Avancement global des tâches" />
          </div>
          <div className="mt-6 sm:mt-8">
            <TaskBreakdown tasks={tasks} />
          </div>
        </section>

        <section className="rounded-3xl bg-card p-4 shadow-sm sm:p-6 xl:col-span-2">
          <h2 className="text-base font-semibold text-ink sm:text-lg">Mes projets</h2>

          {projects.list.length === 0 ? (
            <p className="mt-4 text-sm text-muted sm:mt-6 sm:text-base">Aucun projet pour le moment.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-4 sm:mt-6 sm:gap-6">
              {projects.list.map((project) => (
                <li key={project.id}>
                  <div className="mb-2 flex items-center justify-between gap-2 sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <Link to={`/projets/${project.id}`} className="min-w-0 truncate text-xs font-medium text-ink hover:text-brand-600 sm:text-base">{project.name}</Link>
                        <StatusBadge status={project.status} />
                      </div>
                    </div>
                    <span className={`shrink-0 text-xs font-semibold sm:text-sm ${project.progress === 100 ? 'text-green-600' : 'text-brand-600'}`}>{project.progress}%</span>
                  </div>
                  <ProgressBar
                    value={project.progress}
                    label={`Avancement du projet ${project.name}`}
                    className={project.progress === 100 ? 'bg-green-500' : 'bg-brand-500'}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

function EmployeeDashboard() {
  const query = useQuery({
    queryKey: dashboardKeys.employee,
    queryFn: dashboardApi.employee,
  })

  if (!query.data) {
    return <QueryState isError={query.isError} onRetry={query.refetch} />
  }

  const { projects, tasks } = query.data

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
        <StatCard label="Mes projets" value={projects} icon={FolderKanban} to="/projets" />
        <StatCard label="Mes tâches" value={tasks.total} icon={ListChecks} to="/taches" />
        <StatCard label="En cours" value={tasks.in_progress} icon={Clock} to="/taches?filter=in_progress" />
        <StatCard label="En retard" value={tasks.overdue} icon={AlertTriangle} danger to="/taches?filter=overdue" />
      </div>

      <section className="rounded-3xl bg-card p-4 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold text-ink sm:text-lg">Ma progression</h2>
        <p className="mt-3 text-3xl font-bold text-ink sm:mt-4 sm:text-4xl">{tasks.progress}%</p>
        <p className="mt-1 text-sm text-muted">de mes tâches sont terminées</p>
        <div className="mt-4 sm:mt-6">
          <ProgressBar value={tasks.progress} label="Avancement de mes tâches" />
        </div>
        <div className="mt-6 sm:mt-8">
          <TaskBreakdown tasks={tasks} />
        </div>
      </section>
    </>
  )
}