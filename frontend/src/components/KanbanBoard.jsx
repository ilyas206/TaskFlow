import { useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import KanbanColumn from './KanbanColumn'
import FieldError from './FieldError'

export default function KanbanBoard({
  columns,
  tasks,
  isManager,
  currentUserId,
  onMove,
  onOpenTask,
  onEditTask,
  onDeleteTask,
  onRenameColumn,
  onToggleDoneColumn,
  onDeleteColumn,
  onAddColumn,
  onCancelAddColumn,
  isAddingColumn,
  addColumnError,
}) {
  const [selectedColumnId, setSelectedColumnId] = useState('')

  // Pointer dragging activates after 6px; the keyboard sensor supports dragging from task handles.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  )

  // Managers can move any task. Employees can move tasks they are assigned to.
  const canMoveTask = (task) =>
    isManager || task.assignees.some((assignee) => assignee.id === currentUserId)
  const activeColumn = columns.find((column) => String(column.id) === selectedColumnId) ?? columns[0]

  function handleDragEnd({ active, over }) {
    if (!over) return

    const task = active.data.current.task
    const targetColumnId = over.id

    // Dropped in the same column: nothing to do
    if (task.board_column?.id === targetColumnId) return

    onMove(task.id, targetColumnId)
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      {columns.length > 0 && (
        <div className="mb-4 lg:hidden">
          <label htmlFor="mobile-board-column" className="mb-2 block text-sm font-semibold text-ink">
            Colonne
          </label>
          <select
            id="mobile-board-column"
            value={activeColumn?.id ?? ''}
            onChange={(event) => setSelectedColumnId(event.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-card px-3 py-2.5 text-sm font-medium text-ink outline-none focus:border-brand-500"
          >
            {columns.map((column) => (
              <option key={column.id} value={column.id}>
                {column.name} ({tasks.filter((task) => task.board_column?.id === column.id).length})
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-muted">
            Pour déplacer une tâche, ouvrez ses détails et modifiez sa colonne.
          </p>
        </div>
      )}
      <div className="flex items-start gap-4 overflow-x-auto pb-2">
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            mobileActive={column.id === activeColumn?.id}
            tasks={tasks.filter((task) => task.board_column?.id === column.id)}
            isManager={isManager}
            canMoveTask={canMoveTask}
            onOpenTask={onOpenTask}
            onEditTask={onEditTask}
            onDeleteTask={onDeleteTask}
            onRename={onRenameColumn}
            onToggleDone={onToggleDoneColumn}
            onDelete={onDeleteColumn}
          />
        ))}

        {isManager && (
          <AddColumnForm
            onAdd={onAddColumn}
            onCancel={onCancelAddColumn}
            isSaving={isAddingColumn}
            error={addColumnError}
          />
        )}
      </div>
    </DndContext>
  )
}

// Shows a "+" button, then a small form to name a new column
function AddColumnForm({ onAdd, isSaving, error }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [isDone, setIsDone] = useState(false)

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-full shrink-0 items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-gray-300 p-4 text-sm font-semibold text-muted hover:border-brand-500 hover:text-brand-600 lg:w-72"
      >
        <Plus size={18} />
        Ajouter une colonne
      </button>
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    onAdd(
      { name: name.trim(), is_done: isDone },
      {
        onSuccess: () => {
          setName('')
          setIsDone(false)
          setOpen(false)
        },
      }
    )
  }

  function handleClose(){
    setOpen(false)
    setName('')
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full shrink-0 flex-col gap-3 rounded-3xl bg-card p-4 shadow-sm lg:w-72"
    >
      <input
        required
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-label="Nom de la colonne"
        placeholder="Nom de la colonne"
        className="rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
      />

      <label className="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={isDone}
          onChange={(event) => setIsDone(event.target.checked)}
          className="accent-brand-500"
        />
        Colonne terminée
      </label>

      <FieldError error={error} field="name" />

      <div className="flex justify-end gap-2 pt-5">
        <button
          type="button"
          onClick={handleClose}
          className="rounded-xl px-3 py-2 text-sm font-semibold text-muted hover:bg-surface"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-xl bg-brand-500 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {isSaving ? 'Ajout en cours...' : 'Ajouter'}
        </button>
      </div>
    </form>
  )
}