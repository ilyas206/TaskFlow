import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AlertTriangle, ArrowLeft, Pencil, Play, Square, Trash2, User, UserMinus, UserStar, X } from 'lucide-react'
import { dashboardApi, dashboardKeys } from '../api/dashboard'
import { invalidateProjectData, projectKeys, projectsApi } from '../api/projects'
import { userKeys, usersApi } from '../api/users'
import ProgressBar from '../components/ProgressBar'
import ProjectForm from '../components/ProjectForm'
import StatusBadge from '../components/StatusBadge'
import TaskBreakdown from '../components/TaskBreakdown'
import ProjectTaskList from '../components/ProjectTaskList'
import FieldError from '../components/FieldError'
import { useAuth } from '../context/AuthContext'
import { formatDate } from '../lib/format'
import { showSuccessToast } from '../lib/toasts'
import Loader from '../components/Loader'

export default function ProjectDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isManager } = useAuth()
  const [editing, setEditing] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [pendingCompletion, setPendingCompletion] = useState(null)
  const [completionCheckError, setCompletionCheckError] = useState('')
  const [isCheckingTasks, setIsCheckingTasks] = useState(false)
  const projectStatusRef = useRef(null)

  // All hooks run before any early return, as React requires
  const projectQuery = useQuery({
    queryKey: projectKeys.detail(id),
    queryFn: () => projectsApi.get(id),
    retry: false,
  })

  // Task statistics for this project. Members and managers can read them.
  const statsQuery = useQuery({
    queryKey: dashboardKeys.project(id),
    queryFn: () => dashboardApi.project(id),
    retry: false,
  })

  // Only managers can list all users, so the query runs only for them
  const usersQuery = useQuery({
    queryKey: userKeys.list,
    queryFn: usersApi.list,
    enabled: isManager,
  })

  const updateMutation = useMutation({
    mutationFn: (data) => projectsApi.update(id, data),
    meta: { fieldErrors: true },
    onSuccess: () => {
      invalidateProjectData()
      setEditing(false)
      setPendingCompletion(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => projectsApi.remove(id),
    onSuccess: () => {
      invalidateProjectData()
      navigate('/projets', { replace: true })
    },
  })

  const addMemberMutation = useMutation({
    mutationFn: ({ userId }) => projectsApi.addMember(id, userId),
    meta: { fieldErrors: true },
    onSuccess: (_data, { name }) => {
      invalidateProjectData()
      setSelectedUserId('')
      showSuccessToast(`${name} ajouté au projet.`)
    },
  })

  const removeMemberMutation = useMutation({
    mutationFn: ({ userId }) => projectsApi.removeMember(id, userId),
    onSuccess: (_data, { name }) => {
      invalidateProjectData()
      showSuccessToast(`${name} retiré du projet.`)
    },
  })

  function cancelEdit() {
    setEditing(false)
    setPendingCompletion(null)
    setCompletionCheckError('')
    updateMutation.reset()
  }

  if (projectQuery.isPending) {
    return (
      <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center lg:min-h-[calc(100vh-3rem)]">
        <Loader />
      </div>
    )
  }

  // A 403 or 404 both end up here: the project is missing or not visible to this user
  if (projectQuery.isError) {
    return (
      <div className="rounded-3xl bg-card p-10 shadow-sm">
        <Link to="/projets" className="mt-4 inline-block font-semibold text-brand-600">
          Retour aux projets
        </Link>
      </div>
    )
  }

  const project = projectQuery.data
  const stats = statsQuery.data?.tasks

  async function handleProjectSubmit(data) {
    setCompletionCheckError('')

    if (data.status !== 'completed' || project.status === 'completed') {
      updateMutation.mutate(data)
      return
    }

    setIsCheckingTasks(true)
    const result = await statsQuery.refetch()
    setIsCheckingTasks(false)

    const taskStats = result.data?.tasks
    if (
      result.isError
      || !taskStats
      || !Number.isFinite(taskStats.total)
      || !Number.isFinite(taskStats.done)
    ) {
      setCompletionCheckError('Impossible de vérifier les tâches ouvertes. Réessayez avant de terminer le projet.')
      return
    }

    const { total, done } = taskStats
    const unfinishedCount = Math.max(0, total - done)

    if (unfinishedCount > 0) {
      setPendingCompletion({ data, unfinishedCount })
      return
    }

    updateMutation.mutate(data)
  }

  function confirmProjectCompletion() {
    if (!pendingCompletion || updateMutation.isPending) return

    updateMutation.mutate(pendingCompletion.data)
  }

  function dismissCompletionWarning() {
    setPendingCompletion(null)
    projectStatusRef.current?.focus()
  }

  // Employees that are not yet in this project
  const memberIds = project.members.map((member) => member.id)
  const candidates = (usersQuery.data ?? []).filter(
    (user) => user.role === 'employee' && !memberIds.includes(user.id)
  )

  function handleDelete() {
    deleteMutation.reset()
    setConfirmDelete(true)
  }

  function closeDeleteDialog() {
    if (deleteMutation.isPending) return

    setConfirmDelete(false)
    deleteMutation.reset()
  }

  return (
    <div className="flex flex-col gap-6">
      <Link to="/projets" className="flex w-fit items-center gap-2 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} />
        Retour aux projets
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className='w-full'>
          <StatusBadge status={project.status} />
          <div className='w-full mt-2 flex items-center justify-between'>
            <h1 className="text-lg lg:text-3xl line-clamp-2 font-bold text-ink">{project.name}</h1>

            {isManager && !editing && (
              <div className="flex gap-2">
                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-sm font-semibold text-brand-600 hover:text-brand-700 hover:shadow-sm hover:bg-brand-50"
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleteMutation.isPending}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-sm font-semibold text-red-600 hover:text-red-700 hover:shadow-sm hover:bg-red-50 disabled:opacity-60"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )}
          </div>
          <div className='mt-3 flex items-center text-center gap-1'>
            <span title="Date de début du projet" className="flex items-center justify-center gap-2 w-1/2 bg-green-50 text-green-700 text-sm lg:text-base font-semibold p-2 rounded-md">
              <Play size={17} aria-hidden="true" />
              Début 
              <span>{formatDate(project.start_date)}</span>
            </span>
            
            <span title="Date de fin prévue du projet" className="flex items-center justify-center gap-2 w-1/2 bg-yellow-50 text-yellow-700 text-sm lg:text-base font-semibold p-2 rounded-md">
              <Square size={17} aria-hidden="true"/>
              Fin
              <span>{formatDate(project.end_date)}</span>
            </span>  
          </div>
          {
            !isManager && 
            <span title="Manager du projet" className="flex items-center justify-center gap-2 mt-1 bg-brand-50 text-brand-600 text-sm lg:text-base font-semibold p-2 rounded-md">
              <UserStar size={15} aria-hidden="true" />
              Manager 
              <span>{project.manager?.name}</span>
            </span>
          }
          {project.description && <p className="mt-3 text-xs/relaxed lg:text-sm/relaxed text-ink">{project.description}</p>}
        </div>
      </div>

      {isManager && editing && (
        <section className="rounded-2xl bg-card p-4 lg:p-8 shadow-sm">
          <h2 className="mb-6 text-base lg:text-lg font-semibold text-ink">Modifier le projet</h2>
          <ProjectForm
            key={project.id}
            project={project}
            onSubmit={handleProjectSubmit}
            onCancel={cancelEdit}
            onFormChange={() => {
              setPendingCompletion(null)
              setCompletionCheckError('')
            }}
            statusRef={projectStatusRef}
            isSubmitting={updateMutation.isPending}
            isCheckingTasks={isCheckingTasks}
            error={updateMutation.error}
          />
          {completionCheckError && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {completionCheckError}
            </p>
          )}
          {pendingCompletion && (
            <div className="mt-5 rounded-2xl border border-yellow-300 bg-yellow-50 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-yellow-700" />
                <div>
                  <h3 className="font-semibold text-ink">Des tâches restent à terminer</h3>
                  <p role="alert" className="mt-1 text-sm text-ink">
                    {pendingCompletion.unfinishedCount === 1
                      ? 'Il reste 1 tâche inachevée.'
                      : `Il reste ${pendingCompletion.unfinishedCount} tâches inachevées.`}{' '}
                    Le projet peut être terminé sans modifier l’état de ces tâches. Voulez-vous continuer ?
                  </p>
                </div>
              </div>
              <div role="group" aria-label="Confirmation de fin du projet" className="mt-4 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={dismissCompletionWarning}
                  disabled={updateMutation.isPending}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-muted hover:text-ink disabled:opacity-60"
                >
                  Continuer la modification
                </button>
                <button
                  type="button"
                  onClick={confirmProjectCompletion}
                  disabled={updateMutation.isPending}
                  className="rounded-xl bg-yellow-500 px-4 py-2 text-sm font-semibold text-white hover:bg-yellow-600 disabled:opacity-60"
                >
                  {updateMutation.isPending ? 'Enregistrement...' : 'Terminer quand même'}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Progress and task counts come from the Step 7 endpoint */}
        <section className="rounded-3xl bg-card p-6 shadow-sm xl:col-span-2">
          <h2 className="text-lg font-semibold text-ink">Avancement</h2>

          {stats ? (
            <>
              <p className="mt-4 text-4xl font-bold text-ink">{stats.progress}%</p>
              <p className="mt-1 text-xs lg:text-sm text-muted">des tâches sont terminées</p>
              <div className="mt-6">
                <ProgressBar value={stats.progress} label={`Avancement du projet ${project.name}`} />
              </div>
              <div className="mt-8">
                <TaskBreakdown tasks={stats} />
              </div>
              {stats.overdue > 0 && (
                <p className="mt-6 text-xs lg:text-sm font-medium text-red-600">
                  {stats.overdue} tâche(s) en retard
                </p>
              )}
            </>
          ) : statsQuery.isPending ? (
            <div className="mt-4 flex h-24 items-center justify-center">
              <Loader />
            </div>
          ) : null}
        </section>

        <section className="rounded-3xl bg-card p-6 shadow-sm">
          <div className='flex items-center justify-between'>
            <h2 className="text-lg font-semibold text-ink">Membres</h2>
            <span className='flex items-center justify-center gap-1 rounded-lg font-semibold py-1.5 px-2.5 lg:py-2 lg:px-3 text-xs lg:text-base bg-brand-50 text-brand-600'>
              <User size={16}/>
              {project.members.length}
            </span>
          </div>

          {project.members.length === 0 ? (
            <p className="mt-4 rounded-xl bg-surface p-4 text-sm text-muted">
              Aucun membre pour le moment. Ajoutez un employé ci-dessous pour pouvoir lui assigner des tâches.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {project.members.map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm lg:text-base font-medium text-ink">{member.name}</p>
                    <p className="truncate text-xs text-muted">{member.email}</p>
                  </div>
                  {isManager && (
                    <button
                      title='Retirer du projet'
                      onClick={() => removeMemberMutation.mutate({ userId: member.id, name: member.name })}
                      disabled={removeMemberMutation.isPending}
                      aria-label={removeMemberMutation.isPending && removeMemberMutation.variables?.userId === member.id
                        ? `Retrait de ${member.name} en cours`
                        : `Retirer ${member.name} du projet`}
                      className="flex items-center gap-2 rounded-lg p-2 text-sm text-muted hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <UserMinus size={16} />
                      <span className='hidden lg:block'>
                        {removeMemberMutation.isPending && removeMemberMutation.variables?.userId === member.id
                          ? 'Retrait...'
                          : 'Retirer du projet'}
                      </span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {isManager && (
            <div className="mt-6 flex flex-col gap-3  pt-6">
              {usersQuery.isPending ? (
                <p className="text-sm text-muted">Chargement des employés...</p>
              ) : usersQuery.isError ? (
                <div role="alert" className="flex flex-col gap-2 text-sm text-red-600">
                  <p>Impossible de charger la liste des employés.</p>
                  <button
                    type="button"
                    onClick={() => usersQuery.refetch()}
                    className="w-fit font-semibold underline"
                  >
                    Réessayer
                  </button>
                </div>
              ) : candidates.length === 0 ? (
                <p className="text-sm text-muted">
                  Aucun employé disponible à ajouter.{' '}
                  <Link to="/utilisateurs" className="font-semibold text-brand-600 hover:text-brand-700">
                    Gérer les utilisateurs
                  </Link>
                </p>
              ) : (
                <>
                  <select
                    aria-label="Choisir un employé"
                    value={selectedUserId}
                    onChange={(event) => setSelectedUserId(event.target.value)}
                    className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                  >
                    <option value="">Choisir un employé</option>
                    {candidates.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                  <FieldError error={addMemberMutation.error} field="user_id" />

                  <button
                    onClick={() => {
                      const candidate = candidates.find((user) => user.id === Number(selectedUserId))
                      if (candidate) addMemberMutation.mutate({ userId: candidate.id, name: candidate.name })
                    }}
                    disabled={!selectedUserId || addMemberMutation.isPending}
                    className="rounded-xl bg-brand-500 px-4 py-2.5 text-xs lg:text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
                  >
                    {addMemberMutation.isPending ? 'Ajout en cours...' : 'Ajouter au projet'}
                  </button>
                </>
              )}

            </div>
          )}
        </section>
      </div>

      <ProjectTaskList project={project} />

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface/50 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDeleteDialog()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') closeDeleteDialog()
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-project-title"
            className="w-full max-w-md rounded-3xl bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                <AlertTriangle size={22} />
              </div>
              <div className="min-w-0 flex-1">
                <h2 id="delete-project-title" className="text-lg font-semibold text-ink">
                  Supprimer ce projet ?
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted">
                  <span className="font-semibold text-ink">{project.name}</span> et toutes ses tâches
                  seront supprimés définitivement. Cette action est irréversible.
                </p>
              </div>
              <button
                type="button"
                onClick={closeDeleteDialog}
                disabled={deleteMutation.isPending}
                aria-label="Fermer"
                className="rounded-lg p-1.5 text-muted transition hover:bg-surface hover:text-ink disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                autoFocus
                onClick={closeDeleteDialog}
                disabled={deleteMutation.isPending}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted transition hover:bg-surface disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isPending}
                className="flex items-center gap-2 rounded-xl bg-red-400 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Trash2 size={15} />
                {deleteMutation.isPending ? 'Suppression...' : 'Supprimer le projet'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}