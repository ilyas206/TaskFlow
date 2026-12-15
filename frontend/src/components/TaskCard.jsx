import { useDraggable } from '@dnd-kit/core'
import { CalendarDays, GripVertical, Pencil, Trash2 } from 'lucide-react'
import { formatDate } from '../lib/format'
import { priorityLabels } from '../lib/labels'
import { getAvatarColor, initials } from '../lib/taskEvents'

const priorityStyles = {
  low: 'bg-green-50 text-green-700',
  medium: 'bg-yellow-50 text-yellow-700',
  high: 'bg-red-50 text-red-600',
}

// One card on the board. The card is draggable only when the user is allowed to move it.
export default function TaskCard({ task, draggable, canManage, onOpen, onEdit, onDelete }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } = useDraggable({
    id: `task-${task.id}`,
    data: { task },
    disabled: !draggable,
  })

  // Moves the card with the pointer while dragging
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined

  return (
    <article
      ref={setNodeRef}
      style={style}
      onClick={() => onOpen(task)}
      className={`flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-sm ${
        isDragging ? 'opacity-50' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            onOpen(task)
          }}
          className="min-w-0 text-left font-medium text-ink hover:text-brand-600"
        >
          {task.title}
        </button>
        <div className="flex shrink-0 items-center gap-1">
          {draggable && (
            <button
              type="button"
              ref={setActivatorNodeRef}
              {...attributes}
              {...listeners}
              onClick={(event) => event.stopPropagation()}
              aria-label={`Déplacer la tâche ${task.title}`}
              title="Déplacer la tâche"
              className="cursor-grab touch-none rounded-lg p-1.5 text-muted hover:bg-surface hover:text-ink active:cursor-grabbing"
            >
              <GripVertical size={16} aria-hidden="true" />
            </button>
          )}
          {canManage && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onEdit(task)
                }}
                title="Modifier"
                aria-label={`Modifier la tâche ${task.title}`}
                className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-ink"
              >
                <Pencil size={14} />
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onDelete(task)
                }}
                title="Supprimer"
                aria-label={`Supprimer la tâche ${task.title}`}
                className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={14} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span title='priorité' className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${priorityStyles[task.priority]}`}>
          {priorityLabels[task.priority]}
        </span>
        {task.is_overdue && (
          <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-600">
            En retard
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3 text-xs text-muted">
        <div className="flex items-center gap-1.5">
          {task.assignees.length > 0 ? (
            task.assignees.map((assignee) => (
              <span
                key={assignee.id ?? assignee.name}
                title={assignee.name}
                aria-label={assignee.name}
                className="flex size-7 items-center justify-center rounded-full text-xs font-semibold text-white"
                style={{ backgroundColor: getAvatarColor(assignee.id ?? assignee.name) }}
              >
                {initials(assignee.name)}
              </span>
            ))
          ) : (
            <span>Non assignée</span>
          )}
        </div>
        <span
          className={`inline-flex w-fit items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs ${
            task.is_overdue
              ? 'bg-red-50 text-red-700'
              : 'bg-brand-50 text-brand-700'
          }`}
        >
          <CalendarDays size={14} aria-hidden="true" />
          <span>Échéance</span>
          <span className="font-semibold">{formatDate(task.due_date)}</span>
        </span>
      </div>
    </article>
  )
}