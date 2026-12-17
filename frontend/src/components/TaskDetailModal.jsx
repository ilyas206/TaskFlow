import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { MessageSquareText, Play, Square, TextAlignStart, X } from 'lucide-react'
import { columnKeys, columnsApi } from '../api/columns'
import { taskKeys, tasksApi } from '../api/tasks'
import { useAuth } from '../context/AuthContext'
import { useTaskMutations } from '../hooks/useTaskMutations'
import { formatDate } from '../lib/format'
import { priorityLabels } from '../lib/labels'
import { queryClient } from '../lib/queryClient'
import { getAvatarColor, initials } from '../lib/taskEvents'
import { showSuccessToast } from '../lib/toasts'
import TaskActivity from './TaskActivity'
import Loader from './Loader'
import FieldError from './FieldError'
import tasksImg from '../assets/tasks_not_loaded.png'

const priorityStyles = {
  low: 'bg-green-50 text-green-700',
  medium: 'bg-yellow-50 text-yellow-700',
  high: 'bg-red-50 text-red-700',
}

// Task details on the left, comments and activity on the right
export default function TaskDetailModal({ taskId, projectId, onClose }) {
  const { user, isManager } = useAuth()
  const [comment, setComment] = useState('')
  const [expandedDescriptionTaskId, setExpandedDescriptionTaskId] = useState(null)
  const dialogRef = useRef(null)

  const taskQuery = useQuery({
    queryKey: taskKeys.detail(taskId),
    queryFn: () => tasksApi.get(taskId),
  })

  const eventsQuery = useQuery({
    queryKey: taskKeys.events(taskId),
    queryFn: () => tasksApi.events(taskId),
  })

  // Shares the board's cache, so no extra request is made if the board is open
  const columnsQuery = useQuery({
    queryKey: columnKeys.list(projectId),
    queryFn: () => columnsApi.list(projectId),
  })

  const mutations = useTaskMutations(projectId)

  const addComment = useMutation({
    mutationFn: (body) => tasksApi.addComment(taskId, body),
    meta: { fieldErrors: true },
    onSuccess: () => {
      setComment('')
      queryClient.invalidateQueries({ queryKey: taskKeys.events(taskId) })
      showSuccessToast('Commentaire ajouté.')
    },
  })

  const updateComment = useMutation({
    mutationFn: ({ id, body }) => tasksApi.updateComment(id, body),
    meta: { fieldErrors: true },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.events(taskId) })
      showSuccessToast('Commentaire modifié.')
    },
  })

  const deleteComment = useMutation({
    mutationFn: (id) => tasksApi.deleteComment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.events(taskId) })
      showSuccessToast('Commentaire supprimé.')
    },
  })

  // Keep keyboard focus in the modal and restore it to the opener when the modal closes.
  useEffect(() => {
    const previouslyFocusedElement = document.activeElement
    dialogRef.current?.focus()

    return () => {
      if (previouslyFocusedElement instanceof HTMLElement && previouslyFocusedElement.isConnected) {
        previouslyFocusedElement.focus()
      }
    }
  }, [])

  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return

      const dialog = dialogRef.current
      if (!dialog) return

      const focusableElements = Array.from(
        dialog.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.getAttribute('aria-hidden') !== 'true' && element.getClientRects().length > 0)

      if (focusableElements.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]
      const activeElement = document.activeElement

      if (!dialog.contains(activeElement)) {
        event.preventDefault()
        const targetElement = event.shiftKey ? lastElement : firstElement
        targetElement.focus()
      } else if (event.shiftKey && (activeElement === firstElement || activeElement === dialog)) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && (activeElement === lastElement || activeElement === dialog)) {
        event.preventDefault()
        firstElement.focus()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const task = taskQuery.data
  const columns = columnsQuery.data ?? []
  const isDescriptionExpanded = expandedDescriptionTaskId === task?.id

  // Managers and assignees can move the task and comment on it
  const isAssignee = task?.assignees?.some((assignee) => assignee.id === user?.id)
  const canAct = isManager || isAssignee

  function handleSubmitComment(event) {
    event.preventDefault()
    const body = comment.trim()
    if (body) addComment.mutate(body)
  }

  function handleCommentKeyDown(event) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    if (comment.trim() && !addComment.isPending) event.currentTarget.form.requestSubmit()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-6"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={task ? undefined : 'Détails de la tâche'}
        aria-labelledby={task ? 'task-title' : undefined}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="grid h-[90vh] max-h-[90vh] w-full max-w-5xl grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-3xl bg-card shadow-xl lg:h-auto lg:grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[1.3fr_1fr]"
      >
        {!task ? (
          <div className="col-span-full row-span-full">
            {taskQuery.isError ?
              <div className="flex flex-col items-center justify-center py-10">
                <img src={tasksImg} alt="" aria-hidden="true" className="w-72 mb-5" />
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => taskQuery.refetch()}
                    className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
                  >
                    Réessayer
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl px-4 py-2 text-sm font-semibold text-muted hover:bg-surface"
                  >
                    Fermer
                  </button>
                </div>
              </div> 
            : <div className="flex h-72 items-center justify-center">
              <Loader />
            </div>}
          </div>
        ) : (
          <>
            <header className="col-span-full flex flex-wrap-reverse items-center justify-between gap-4 border-b border-surface px-6 py-4">
              <div className="flex w-full min-w-0 flex-wrap items-center gap-2 lg:w-auto lg:gap-4">
                <div className="flex w-full min-w-0 items-center justify-center gap-2 rounded-xl bg-surface px-3 py-2 lg:w-auto lg:justify-start">
                  <span className="text-xs font-medium text-muted">Projet</span>
                  <span className="max-w-80 truncate text-xs lg:text-sm font-semibold text-ink" title={task.project?.name}>
                    {task.project?.name || '—'}
                  </span>
                </div>
                <div className="flex w-full min-w-0 items-center justify-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-brand-700 lg:w-auto lg:justify-start">
                  <span className="text-xs font-medium">Manager</span>
                  <span className="max-w-80 truncate text-xs lg:text-sm font-semibold">
                    {task.project?.manager?.name || '—'}
                  </span>
                </div>
                <div className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 lg:w-auto lg:justify-start ${priorityStyles[task.priority]}`}>
                  <span className="text-xs font-medium">Priorité</span>
                  <span className="text-xs lg:text-sm font-semibold">{priorityLabels[task.priority] || '—'}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                title="Fermer"
                aria-label="Fermer"
                className="ml-auto shrink-0 rounded-lg p-2 text-muted hover:bg-surface hover:text-ink lg:ml-0"
              >
                <X size={18} />
              </button>
            </header>

            <div className="col-span-full min-h-0 overflow-y-auto lg:contents">
              {/* Left: details */}
              <section className="flex flex-col gap-5 p-6 lg:min-h-0 lg:overflow-y-auto">
              <h2 id="task-title" className="text-lg lg:text-2xl font-bold text-ink">{task.title}</h2>

              <dl className="grid grid-cols-2 gap-2 lg:gap-4 text-sm">
                <Detail label="Début" value={formatDate(task.start_date)} tone="start" icon={<Play size={15} aria-hidden="true" />} />
                <Detail label="Échéance" value={formatDate(task.due_date)} tone={task.is_overdue ? 'overdue' : 'due'} icon={<Square size={15} aria-hidden="true" />} />
              </dl>

              <div>
                <label
                  htmlFor="task-column"
                  className="mb-2 block text-sm font-semibold text-ink"
                >
                  Colonne
                </label>
                <select
                  id="task-column"
                  value={task.board_column?.id ?? ''}
                  disabled={!canAct || mutations.move.isPending}
                  onChange={(event) =>
                    mutations.move.mutate({ id: task.id, boardColumnId: Number(event.target.value) })
                  }
                  className="max-w-48 rounded-xl border border-gray-200 bg-card px-3 py-2 text-sm font-semibold text-brand-700 outline-none focus:border-brand-500 disabled:bg-surface disabled:text-muted"
                >
                  {columns.map((column) => (
                    <option key={column.id} value={column.id}>
                      {column.name}
                    </option>
                  ))}
                </select>
                <FieldError error={mutations.move.error} field="board_column_id" />
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold text-ink">Employés assignés</h3>
                {task.assignees.length === 0 ? (
                  <p className="text-sm text-muted">Non assignée.</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {task.assignees.map((assignee) => (
                      <li
                        key={assignee.id}
                        className="flex items-center gap-2 rounded-full bg-brand-50 py-1 pl-1 pr-3 text-xs lg:text-sm font-medium text-brand-700"
                      >
                        <span
                          className="flex h-7 w-7 lg:h-8 lg:w-8 items-center justify-center rounded-full text-xs font-semibold text-white"
                          style={{ backgroundColor: getAvatarColor(assignee.id) }}
                        >
                          {initials(assignee.name)}
                        </span>
                        {assignee.name}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <div className='flex items-center gap-3 mb-2'>
                    <TextAlignStart size={16} />
                    <h3 className="text-sm font-semibold text-ink">Description</h3>
                </div>
                <p
                  id="task-description"
                  className={`whitespace-pre-line text-sm text-muted ${isDescriptionExpanded ? '' : 'line-clamp-10'}`}
                >
                  {task.description || 'Aucune description.'}
                </p>
                {task.description && (
                  <button
                    type="button"
                    aria-expanded={isDescriptionExpanded}
                    aria-controls="task-description"
                    onClick={() => setExpandedDescriptionTaskId(isDescriptionExpanded ? null : task.id)}
                    className="mt-2 text-sm font-semibold text-brand-600 hover:text-brand-700"
                  >
                    {isDescriptionExpanded ? 'Afficher moins' : 'Afficher plus'}
                  </button>
                )}
              </div> 
              </section>

              {/* Right: comments and activity */}
              <section className="flex flex-col gap-4 border-t border-surface bg-surface/60 p-8 lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
              <div className='flex items-center gap-3'>
                <MessageSquareText size={18} />
                <h3 className="font-semibold text-ink">Commentaires et activité</h3>
              </div>

              {canAct && (
                <form onSubmit={handleSubmitComment} className="flex flex-col gap-2">
                  <label htmlFor="task-comment" className="sr-only">Votre commentaire</label>
                  <textarea
                    id="task-comment"
                    rows={1}
                    maxLength={2000}
                    value={comment}
                    disabled={addComment.isPending}
                    onChange={(event) => setComment(event.target.value)}
                    onKeyDown={handleCommentKeyDown}
                    placeholder="Écrire un commentaire..."
                    className="rounded-xl border border-gray-200 bg-card px-4 py-3 text-sm outline-none focus:border-brand-500 disabled:opacity-60"
                  />
                  <FieldError error={addComment.error} field="body" />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!comment.trim() || addComment.isPending}
                      className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {addComment.isPending ? 'Envoi en cours...' : 'Envoyer'}
                    </button>
                  </div>
                </form>
              )}

              <TaskActivity
                events={eventsQuery.data ?? []}
                isPending={eventsQuery.isPending}
                isError={eventsQuery.isError}
                isFetching={eventsQuery.isFetching}
                onRetry={() => eventsQuery.refetch()}
                canModerate={task.project?.manager_id === user?.id}
                isSaving={updateComment.isPending}
                isDeleting={deleteComment.isPending}
                onUpdateComment={(id, body) => updateComment.mutateAsync({ id, body })}
                onDeleteComment={(id) => deleteComment.mutate(id)}
              />
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Detail({ label, value, tone = 'due', icon }) {
  const isOverdue = tone === 'overdue'
  const cardColor = tone === 'start'
    ? 'bg-green-50 text-green-700'
    : isOverdue
      ? 'bg-red-50 text-red-700'
      : 'bg-yellow-50 text-yellow-700'
  const labelColor = tone === 'start'
    ? 'text-green-700'
    : isOverdue
      ? 'text-red-700'
      : 'text-yellow-700'

  return (
    <div className={`rounded-2xl p-4 ${cardColor}`}>
      <dt className={`flex items-center gap-1.5 text-xs font-medium ${labelColor}`}>
        {icon && <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">{icon}</span>}
        {label}
      </dt>
      <div className='flex items-end flex-wrap gap-1 font-semibold'>
        <dd className="mt-1 ">{value || '—'}</dd>
        {
          isOverdue && <dd className=''> · En retard</dd>
        }
        </div>
    </div>
  )
}