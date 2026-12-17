import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { columnKeys, columnsApi } from '../api/columns'
import { taskKeys, tasksApi } from '../api/tasks'
import { useAuth } from '../context/AuthContext'
import { useColumnMutations } from '../hooks/useColumnMutations'
import { useTaskMutations } from '../hooks/useTaskMutations'
import BoardImg from '../assets/kanban_board.png'
import { getErrorMessage, getFieldErrors } from '../lib/errors'
import { priorityLabels } from '../lib/labels'
import { showToast } from '../lib/toasts'
import KanbanBoard from './KanbanBoard'
import TaskDetailModal from './TaskDetailModal'
import TaskForm from './TaskForm'
import Loader from './Loader'
import FieldError from './FieldError'

const SELECT = 'w-full rounded-xl border border-gray-200 px-2 lg:px-3 py-2 text-xs lg:text-sm outline-none focus:border-brand-500'

// The task section of a project page: filters, the task form, and the Kanban board.
// editor is null (closed), 'new' (create form), or the task being edited.
export default function ProjectBoard({ project }) {
  const { user, isManager } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [editor, setEditor] = useState(null)
  const [openTaskId, setOpenTaskId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [columnToRename, setColumnToRename] = useState(null)
  const [columnName, setColumnName] = useState('')
  const search = searchParams.get('search') ?? ''
  const filterAssignee = searchParams.get('assignee') ?? ''
  const filterPriority = searchParams.get('priority') ?? ''
  const filterColumn = searchParams.get('board_column_id') ?? ''
  const filterDueDate = searchParams.get('due_date') ?? ''
  const [debouncedSearch, setDebouncedSearch] = useState(search)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)

    return () => window.clearTimeout(timeoutId)
  }, [search])

  const taskMutations = useTaskMutations(project.id)
  const columnMutations = useColumnMutations(project.id)

  const columnsQuery = useQuery({
    queryKey: columnKeys.list(project.id),
    queryFn: () => columnsApi.list(project.id),
  })

  const tasksQuery = useQuery({
    queryKey: taskKeys.filteredProject(project.id, {
      search: debouncedSearch,
      assignee: filterAssignee,
      priority: filterPriority,
      board_column_id: filterColumn,
      due_date: filterDueDate,
    }),
    queryFn: () => tasksApi.listByProject(project.id, {
      search: debouncedSearch || undefined,
      assignee: filterAssignee || undefined,
      priority: filterPriority || undefined,
      board_column_id: filterColumn || undefined,
      due_date: filterDueDate || undefined,
    }),
  })

  const columns = columnsQuery.data ?? []
  const tasks = tasksQuery.data ?? []
  const hasFilters = Boolean(search || filterAssignee || filterPriority || filterColumn || filterDueDate)

  const isSaving = taskMutations.create.isPending || taskMutations.update.isPending
  const saveError = taskMutations.create.error ?? taskMutations.update.error

  function handleSubmit(data) {
    const close = { onSuccess: () => setEditor(null) }

    if (editor === 'new') {
      taskMutations.create.mutate(data, close)
    } else {
      taskMutations.update.mutate({ id: editor.id, data }, close)
    }
  }

  function cancelTaskForm() {
    setEditor(null)
    taskMutations.create.reset()
    taskMutations.update.reset()
  }

  function handleDeleteTask(task) {
    requestDelete('task', task)
  }

  function getDeleteMutation(type) {
    return type === 'task' ? taskMutations.remove : columnMutations.remove
  }

  function requestDelete(type, item) {
    getDeleteMutation(type).reset()
    setDeleteTarget({ type, item })
  }

  function closeDeleteDialog() {
    if (!deleteTarget) return

    const mutation = getDeleteMutation(deleteTarget.type)
    if (mutation.isPending) return

    setDeleteTarget(null)
    mutation.reset()
  }

  function confirmDelete() {
    if (!deleteTarget) return

    getDeleteMutation(deleteTarget.type).mutate(deleteTarget.item.id, {
      onSuccess: () => setDeleteTarget(null),
    })
  }

  function handleRenameColumn(column) {
    if (!columnMutations.update.isPending) columnMutations.update.reset()
    setColumnToRename(column)
    setColumnName(column.name)
  }

  function closeRenameDialog() {
    if (columnMutations.update.isPending) return

    setColumnToRename(null)
    columnMutations.update.reset()
  }

  function handleRenameSubmit(event) {
    event.preventDefault()
    const name = columnName.trim()
    if (!columnToRename || !name || name === columnToRename.name) return

    columnMutations.update.mutate(
      { id: columnToRename.id, data: { name } },
      {
        onSuccess: () => setColumnToRename(null),
      },
    )
  }

  function showFieldErrorToast(error) {
    if (Object.keys(getFieldErrors(error)).length > 0) {
      showToast(getErrorMessage(error))
    }
  }

  function handleToggleDoneColumn(column) {
    columnMutations.update.mutate(
      { id: column.id, data: { is_done: !column.is_done } },
      { onError: showFieldErrorToast }
    )
  }

  function handleDeleteColumn(column) {
    requestDelete('column', column)
  }

  function updateFilter(key, value, replace = false) {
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

  const loadFailed = columnsQuery.isError || tasksQuery.isError
  const deleteMutation = deleteTarget ? getDeleteMutation(deleteTarget.type) : null
  const deleteItemLabel = deleteTarget?.type === 'task' ? 'tâche' : 'colonne'
  const deleteItemName = deleteTarget?.type === 'task'
    ? deleteTarget.item.title
    : deleteTarget?.item.name

  return (
    <section className="rounded-3xl bg-card p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-ink">
          Tâches ({tasks.length})
        </h2>
        {isManager && !editor && (
          <button
            onClick={() => setEditor('new')}
            className="flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-xs lg:text-sm w-full lg:w-auto font-semibold text-white hover:bg-brand-600"
          >
            <Plus size={16} />
            Nouvelle tâche
          </button>
        )}

        <div className="flex flex-wrap gap-2 w-full">
          {
            !editor && <div className='w-full'>
              <label className="relative col-span-2">
                <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => updateFilter('search', event.target.value, true)}
                  placeholder="Rechercher une tâche..."
                  aria-label="Rechercher une tâche"
                  className="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-xs lg:text-sm outline-none focus:border-brand-500"
                />
              </label>

              <div className='grid grid-cols-2 lg:flex lg:w-auto w-full gap-1 mt-3'>
                <select aria-label="Filtrer par employé assigné" value={filterAssignee} onChange={(e) => updateFilter('assignee', e.target.value)} className={SELECT}>
                  <option value="">Tous les employés</option>
                  {project.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>

                <select aria-label="Filtrer par priorité" value={filterPriority} onChange={(e) => updateFilter('priority', e.target.value)} className={SELECT}>
                  <option value="">Toutes les priorités</option>
                  {Object.entries(priorityLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>

                <select aria-label="Filtrer par colonne" value={filterColumn} onChange={(e) => updateFilter('board_column_id', e.target.value)} className={SELECT}>
                  <option value="">Toutes les colonnes</option>
                  {columns.map((column) => (
                    <option key={column.id} value={column.id}>{column.name}</option>
                  ))}
                </select>

                <select aria-label="Filtrer par échéance" value={filterDueDate} onChange={(e) => updateFilter('due_date', e.target.value)} className={SELECT}>
                  <option value="">Toutes les échéances</option>
                  <option value="overdue">En retard</option>
                  <option value="upcoming">À venir</option>
                  <option value="none">Sans échéance</option>
                </select>
              </div>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="col-span-2 rounded-xl px-3 py-2 mt-2 text-xs font-semibold text-brand-600 hover:bg-brand-50 lg:col-span-1 w-full lg:w-auto"
                >
                  Effacer les filtres
                </button>
              )}
            </div>
          }
        </div>
      </div>

      {editor && (
        <div className="mt-6 rounded-2xl bg-surface p-6">
          <h3 className="mb-6 font-semibold text-ink">
            {editor === 'new' ? 'Nouvelle tâche' : 'Modifier la tâche'}
          </h3>
          <TaskForm
            key={editor === 'new' ? 'new' : editor.id}
            task={editor === 'new' ? null : editor}
            columns={columns}
            members={project.members}
            onSubmit={handleSubmit}
            onCancel={cancelTaskForm}
            isSubmitting={isSaving}
            error={saveError}
          />
        </div>
      )}

      {(columnsQuery.isPending) && (
        <div className="flex h-72 items-center justify-center">
          <Loader />
        </div>
      )}

      {loadFailed && (
        <div className="flex flex-col items-center justify-center mt-10">
          <img src={BoardImg} className="w-72 mb-5" />
          <button
            onClick={() => {
              columnsQuery.refetch()
              tasksQuery.refetch()
            }}
            className="mt-3 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Réessayer
          </button>
        </div>
      )}

      {columns.length > 0 && (
        <div className="mt-6">
          <KanbanBoard
            columns={columns}
            tasks={tasks}
            isManager={isManager}
            currentUserId={user?.id}
            onOpenTask={(task) => setOpenTaskId(task.id)}
            onMove={(taskId, boardColumnId) =>
              taskMutations.move.mutate(
                { id: taskId, boardColumnId },
                { onError: showFieldErrorToast }
              )
            }
            onEditTask={(task) => setEditor(task)}
            onDeleteTask={handleDeleteTask}
            onRenameColumn={handleRenameColumn}
            onToggleDoneColumn={handleToggleDoneColumn}
            onDeleteColumn={handleDeleteColumn}
            onAddColumn={columnMutations.create.mutate}
            onCancelAddColumn={() => columnMutations.create.reset()}
            isAddingColumn={columnMutations.create.isPending}
            addColumnError={columnMutations.create.error}
          />
        </div>
      )}
      {!loadFailed && columns.length > 0 && tasks.length === 0 && hasFilters && (
        <p className="mt-6 rounded-2xl bg-surface p-6 text-center text-sm text-muted">
          Aucune tâche ne correspond à ces critères.
        </p>
      )}

      {columnToRename && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface/50 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeRenameDialog()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') closeRenameDialog()
          }}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-column-title"
            onSubmit={handleRenameSubmit}
            className="w-full max-w-md rounded-3xl bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <Pencil size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 id="rename-column-title" className="text-lg font-semibold text-ink">
                  Renommer la colonne
                </h3>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Choisissez un nom clair pour cette étape du tableau.
                </p>
              </div>
              <button
                type="button"
                onClick={closeRenameDialog}
                disabled={columnMutations.update.isPending}
                aria-label="Fermer"
                className="rounded-lg p-1.5 text-muted transition hover:bg-surface hover:text-ink disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <label htmlFor="rename-column-name" className="mt-6 block text-sm font-medium text-ink">
              Nom de la colonne
            </label>
            <input
              id="rename-column-name"
              autoFocus
              value={columnName}
              onChange={(event) => setColumnName(event.target.value)}
              disabled={columnMutations.update.isPending}
              className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-ink outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-50 disabled:opacity-60"
            />
            <FieldError error={columnMutations.update.error} field="name" />

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeRenameDialog}
                disabled={columnMutations.update.isPending}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted transition hover:bg-surface disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={
                  columnMutations.update.isPending ||
                  !columnName.trim() ||
                  columnName.trim() === columnToRename.name
                }
                className="rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {columnMutations.update.isPending ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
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
            aria-labelledby="delete-item-title"
            className="w-full max-w-md rounded-3xl bg-card p-6 shadow-2xl"
          >
            <div className="flex items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                <AlertTriangle size={22} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 id="delete-item-title" className="text-lg font-semibold text-ink">
                  Supprimer cette {deleteItemLabel} ?
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  <span className="font-semibold text-ink">{deleteItemName}</span> sera supprimée
                  définitivement. Cette action est irréversible.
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
                onClick={confirmDelete}
                disabled={deleteMutation.isPending}
                className="flex items-center gap-2 rounded-xl bg-red-400 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Trash2 size={15} />
                {deleteMutation.isPending ? 'Suppression...' : `Supprimer la ${deleteItemLabel}`}
              </button>
            </div>
          </div>
        </div>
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