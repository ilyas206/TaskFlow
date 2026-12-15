import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { LayoutGrid, Plus } from 'lucide-react'
import { taskKeys, tasksApi } from '../api/tasks'
import { columnKeys, columnsApi } from '../api/columns'
import { useAuth } from '../context/AuthContext'
import { useTaskMutations } from '../hooks/useTaskMutations'
import TaskForm from './TaskForm'
import Loader from './Loader'
import tasksImg from '../assets/tasks_not_loaded.png'
import TaskEntity from './TaskEntity'

// Task cards shown on the project detail page. "Ouvrir le tableau" opens the board.
export default function ProjectTaskList({ project }) {

  const { isManager } = useAuth()
  const [creating, setCreating] = useState(false)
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
            error={taskMutations.create.error}
          />
        </div>
      )}

      {isPending && <div className="flex h-72 items-center justify-center">
        <Loader />
      </div>}

      {isError && (
        <div className="flex flex-col items-center justify-center rounded-3xl bg-card p-10 shadow-sm">
        <img src={tasksImg} className="w-72 mb-5" />
        <button
          onClick={() => refetch()}
          className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Réessayer
        </button>
      </div>
      )}

      {tasks?.length === 0 && (
        <div className="mt-6 rounded-2xl bg-surface p-5">
          <p className="text-sm font-semibold text-ink">Aucune tâche pour le moment.</p>
          <p className="mt-1 text-sm text-muted">
            {isManager
              ? 'Créez la première tâche avec le bouton « Nouvelle tâche » pour définir le travail de ce projet.'
              : 'Les tâches apparaîtront ici dès que le responsable du projet en aura créé.'}
          </p>
        </div>
      )}

      {tasks?.length > 0 && (
        <ul className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-3">
          {tasks.map(task => <TaskEntity key={task.id} task={task}/>)}
        </ul>
      )}
    </section>
  )
}