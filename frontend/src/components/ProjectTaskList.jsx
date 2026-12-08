import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Dot, LayoutGrid, Play, Plus, Square, SquareKanban, Eye } from 'lucide-react'
import { taskKeys, tasksApi } from '../api/tasks'
import { formatDate } from '../lib/format'
import { columnKeys, columnsApi } from '../api/columns'
import { useAuth } from '../context/AuthContext'
import { useTaskMutations } from '../hooks/useTaskMutations'
import { getErrorMessage } from '../lib/errors'
import TaskForm from './TaskForm'
import Loader from './Loader'
import TaskDetailModal from './TaskDetailModal'
import tasksImg from '../assets/tasks_not_loaded.png'

// Task cards shown on the project detail page. "Ouvrir le tableau" opens the board.
export default function ProjectTaskList({ project }) {

  const { isManager } = useAuth()
  const [creating, setCreating] = useState(false)
  const [openTaskId, setOpenTaskId] = useState(null)
  const taskMutations = useTaskMutations(project.id)

  // Columns are needed only when the form is open
  const columnsQuery = useQuery({
    queryKey: columnKeys.list(project.id),
    queryFn: () => columnsApi.list(project.id),
    enabled: creating,
  })

  function handleCreate(data) {
    taskMutations.create.mutate(data, {
      onSuccess: () => setCreating(false),
    })
  }

  const { data: tasks, isPending, isError, refetch } = useQuery({
    queryKey: taskKeys.project(project.id),
    queryFn: () => tasksApi.listByProject(project.id),
  })

  return (
    <section className="rounded-3xl bg-card p-6 shadow-sm">

      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h2 className="text-lg font-semibold text-ink">Tâches ({tasks?.length ?? 0})</h2>
        <div className="grid w-full grid-cols-2 gap-2 lg:flex lg:w-auto">
          {/* Only managers can create tasks. The backend also rejects employees. */}
          {isManager && !creating && (
            <button
              onClick={() => setCreating(true)}
              className="flex w-full min-w-0 items-center justify-center gap-2 rounded-lg bg-brand-500 px-2 py-1.5 text-center text-xs font-semibold text-white hover:bg-brand-600 lg:w-auto lg:px-3 lg:py-2 lg:text-sm"
            >
              <Plus size={18} />
              Nouvelle tâche
            </button>
          )}
          <Link
            to={`/taches/${project.id}`}
            className="flex w-full min-w-0 items-center justify-center gap-2 rounded-lg bg-brand-50 px-2 py-1.5 text-center text-xs font-semibold text-brand-600 hover:bg-brand-100 lg:w-auto lg:px-3 lg:py-2 lg:text-sm"
          >
              <LayoutGrid size={18} />
              Ouvrir le tableau
          </Link>
        </div>
      </div>

      {creating && (
        <div className="mt-6 rounded-2xl bg-surface p-4 lg:p-8">
          <h3 className="mb-6 text-base lg:text-lg font-semibold text-ink">Nouvelle tâche</h3>
          <TaskForm
            columns={columnsQuery.data ?? []}
            members={project.members}
            onSubmit={handleCreate}
            onCancel={() => {setCreating(false); taskMutations.create.reset()}}
            isSubmitting={taskMutations.create.isPending}
            error={taskMutations.create.error ? getErrorMessage(taskMutations.create.error) : ''}
          />
        </div>
      )}

      {isPending && <div className="flex h-72 items-center justify-center">
        <Loader />
      </div>}

      {isError && (
        <div className="flex flex-col items-center justify-center rounded-3xl bg-card p-10 shadow-sm">
        <img src={tasksImg} className="w-72 mb-5" />
        <p className="text-muted">Impossible de charger les tâches.</p>
        <button
          onClick={() => refetch()}
          className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Réessayer
        </button>
      </div>
      )}

      {tasks?.length === 0 && <p className="mt-6 text-muted">Aucune tâche pour le moment.</p>}

      {tasks?.length > 0 && (
        <ul className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-3">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="flex min-w-0 flex-col gap-3 rounded-2xl border border-surface p-4 md:flex-row md:items-center md:justify-between"
            >
              <div className="w-full min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 truncate font-medium text-ink" title={task.title}>{task.title}</p>
                  <button
                    onClick={() => setOpenTaskId(task.id)}
                    title="Détails"
                    className="shrink-0 rounded-lg p-1.5 text-muted hover:bg-brand-50 hover:text-brand-600"
                  >
                    <Eye size={16} aria-hidden="true" />
                  </button>
                </div>
                <p className="max-w-lg py-1 line-clamp-2 text-xs font-light text-muted">
                  {task.description ? task.description : 'Aucune description.'}
                </p>
                <div className="mt-4 flex w-full flex-col items-stretch gap-2">
                  {task.board_column?.name && (
                    <span className="inline-flex justify-center items-center gap-1.5 w-full rounded-lg bg-brand-50 px-2.5 py-1 text-xs text-brand-700">
                      <SquareKanban size={13} aria-hidden="true" />
                      <span className="font-semibold">{task.board_column.name}</span>
                    </span>
                  )}
                  <span
                    className='inline-flex justify-center items-center w-full gap-1.5 rounded-lg px-2.5 py-1 text-xs bg-brand-500 text-brand-50'
                  >
                    <Play size={13} aria-hidden="true" />
                    <span>Début</span>
                    <span className="font-semibold">{formatDate(task.start_date)}</span>
                  </span>
                  <div
                    className={`flex justify-center items-center w-full gap-1.5 rounded-lg px-2.5 py-1 text-xs ${
                      task.is_overdue ? 'bg-red-700 text-red-50' : 'bg-brand-700 text-brand-50'
                    }`}
                  >
                      <Square size={13} aria-hidden="true" />
                      <span>Échéance</span>
                      <span className="font-semibold">{formatDate(task.due_date)}</span>
                      {task.is_overdue && (
                        <>
                          <Dot size={13} aria-hidden="true" />
                          <span className="font-semibold">En retard</span>
                        </>
                      )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {openTaskId && (
        <TaskDetailModal
          taskId={openTaskId}
          projectId={project.id}
          onClose={() => setOpenTaskId(null)}
        />
      )}
    </section>
  )
}