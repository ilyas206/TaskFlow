import { useState } from 'react'
import { projectStatusLabels } from '../lib/labels'
import FieldError from './FieldError'

const INPUT = 'rounded-xl border border-gray-200 px-4 py-2.5 outline-none focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-60'

// Dates from Laravel look like "2026-01-01T00:00:00.000000Z". The date input needs "2026-01-01".
const toDateInput = (value) => (value ? value.slice(0, 10) : '')

export default function ProjectForm({
  project,
  onSubmit,
  onCancel,
  onFormChange,
  statusRef,
  isSubmitting,
  isCheckingTasks = false,
  error,
}) {
  const [form, setForm] = useState({
    name: project?.name ?? '',
    description: project?.description ?? '',
    start_date: toDateInput(project?.start_date),
    end_date: toDateInput(project?.end_date),
    status: project?.status ?? 'planned',
  })

  // Updates one field and keeps the others
  const setField = (key) => (event) => {
    const { value } = event.target
    setForm((current) => ({ ...current, [key]: value }))
    onFormChange?.()
  }

  const isLocked = isSubmitting || isCheckingTasks

  function handleSubmit(event) {
    event.preventDefault()
    // An empty description is sent as null, which the backend accepts
    onSubmit({ ...form, description: form.description.trim() || null })
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5 md:grid-cols-2">
      <label className="flex flex-col gap-2 text-xs lg:text-sm font-medium text-ink md:col-span-2">
        Nom du projet
        <input required disabled={isLocked} value={form.name} onChange={setField('name')} className={INPUT} />
        <FieldError error={error} field="name" />
      </label>

      <label className="flex flex-col gap-2 text-xs lg:text-sm font-medium text-ink md:col-span-2">
        Description
        <textarea
          rows={3}
          disabled={isLocked}
          value={form.description}
          onChange={setField('description')}
          className={INPUT}
        />
        <FieldError error={error} field="description" />
      </label>

      <label className="flex flex-col gap-2 text-xs lg:text-sm font-medium text-ink">
        Date de début
        <input type="date" required disabled={isLocked} value={form.start_date} onChange={setField('start_date')} className={INPUT} />
        <FieldError error={error} field="start_date" />
      </label>

      <label className="flex flex-col gap-2 text-xs lg:text-sm font-medium text-ink">
        Date de fin
        <input type="date" required disabled={isLocked} value={form.end_date} onChange={setField('end_date')} className={INPUT} />
        <FieldError error={error} field="end_date" />
      </label>

      <label className="flex flex-col gap-2 text-xs lg:text-sm font-medium text-ink md:col-span-2">
        Statut
        <select ref={statusRef} disabled={isLocked} value={form.status} onChange={setField('status')} className={INPUT}>
          {Object.entries(projectStatusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <FieldError error={error} field="status" />
      </label>

      <div className="flex justify-end gap-3 md:col-span-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isLocked}
          className="rounded-xl px-5 py-2.5 text-xs lg:text-sm font-semibold text-muted hover:bg-surface"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={isSubmitting || isCheckingTasks}
          className="rounded-xl bg-brand-500 px-5 py-2.5 text-xs lg:text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {isCheckingTasks ? 'Vérification des tâches...' : isSubmitting ? 'Enregistrement...' : 'Enregistrer'}
        </button>
      </div>
    </form>
  )
}