import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getFieldError } from '../lib/errors'
import { describeEvent, formatEventTime, getAvatarColor, initials } from '../lib/taskEvents'
import Loader from './Loader'

// The right side of the modal: comments and history entries, newest first
export default function TaskActivity({
  events,
  isPending,
  isError,
  isFetching,
  onRetry,
  canModerate,
  isSaving,
  isDeleting,
  onUpdateComment,
  onDeleteComment,
}) {
  const { user } = useAuth()
  const [editingId, setEditingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')

  async function handleSave(eventId) {
    setError('')
    try {
      await onUpdateComment(eventId, draft.trim())
      setEditingId(null)
    } catch (requestError) {
      setError(getFieldError(requestError, 'body') || 'Impossible d’enregistrer le commentaire. Réessayez.')
    }
  }

  if (isPending) {
    return <div className="flex min-h-72 flex-1 items-center justify-center"><Loader /></div>
  }
  if (isError && events.length === 0) {
    return (
      <div role="alert" className="flex min-h-72 flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-sm text-muted">Impossible de charger l’activité.</p>
        <button
          type="button"
          onClick={onRetry}
          disabled={isFetching}
          className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isFetching ? 'Chargement...' : 'Réessayer'}
        </button>
      </div>
    )
  }
  if (events.length === 0) return <p className="flex min-h-72 flex-1 items-center justify-center text-sm text-muted">Aucune activité pour le moment.</p>

  return (
    <div className="flex min-h-0 flex-col gap-4">
      {isError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>Impossible d’actualiser l’activité.</span>
          <button
            type="button"
            onClick={onRetry}
            disabled={isFetching}
            className="shrink-0 font-semibold underline disabled:opacity-60"
          >
            {isFetching ? 'Chargement...' : 'Réessayer'}
          </button>
        </div>
      )}
      <ul className="flex max-h-none flex-col gap-5 overflow-visible pr-2 lg:max-h-[50vh] lg:overflow-y-auto">
        {events.map((event) => (
        <li key={event.id} className="flex items-start gap-3">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
            style={{ backgroundColor: getAvatarColor(event.user_id ?? event.user?.id ?? event.id) }}
          >
            {initials(event.user?.name)}
          </span>

          <div className="min-w-0 flex-1">
            {event.type === 'comment' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className='flex items-center gap-1'>
                    <p className="text-sm font-semibold text-ink">{event.user?.name ?? 'Un utilisateur'}</p>
                    {event.edited_at && <span className="text-xs text-muted">(modifié)</span>}
                  </div>
                  <div className='flex items-center gap-4'>
                    {editingId !== event.id && confirmDeleteId !== event.id && event.user_id === user?.id && (
                      <button
                        type="button"
                        onClick={() => {
                            setDraft(event.body)
                            setError('')
                            setConfirmDeleteId(null)
                            setEditingId(event.id)
                        }}
                        disabled={isSaving}
                        title="Modifier"
                        aria-label={`Modifier le commentaire de ${event.user?.name ?? 'cet utilisateur'}`}
                        className="text-brand-600 hover:text-brand-700 disabled:opacity-50"
                        >
                        <Pencil size={14} aria-hidden="true" />
                      </button>
                    )}
                    {editingId !== event.id && confirmDeleteId !== event.id && (event.user_id === user?.id || canModerate) && (
                      <button
                            type="button"
                            onClick={() => setConfirmDeleteId(event.id)}
                            disabled={isDeleting}
                            title="Supprimer"
                            aria-label={`Supprimer le commentaire de ${event.user?.name ?? 'cet utilisateur'}`}
                            className="text-red-600 hover:text-red-700 disabled:opacity-50"
                        >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {editingId === event.id ? (
                  <div className="mt-1 flex flex-col gap-2">
                    <textarea
                      rows={1}
                      maxLength={2000}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      disabled={isSaving}
                      aria-label={`Modifier le commentaire de ${event.user?.name ?? 'cet utilisateur'}`}
                      className="rounded-xl border border-gray-200 bg-card px-4 py-3 text-sm outline-none focus:border-brand-500"
                    />
                    {error && <p role="alert" className="text-xs text-red-600 sm:text-sm">{error}</p>}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setError('')
                          setEditingId(null)
                        }}
                        disabled={isSaving}
                        className="rounded-xl px-3 py-1.5 text-sm font-semibold text-muted hover:bg-surface disabled:opacity-50"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSave(event.id)}
                        disabled={!draft.trim() || isSaving}
                        className="rounded-xl bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                      >
                        {isSaving ? 'Enregistrement...' : 'Enregistrer'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 whitespace-pre-line rounded-2xl bg-card px-4 py-3 text-sm text-ink">
                    {event.body}
                  </p>
                )}

                {confirmDeleteId === event.id && editingId !== event.id && (
                  <div className="mt-2 flex flex-wrap items-center justify-end gap-2" role="group" aria-label="Confirmation de suppression">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      disabled={isDeleting}
                      className="rounded-xl px-3 py-1.5 text-sm font-semibold text-muted hover:bg-surface disabled:opacity-50"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteComment(event.id)}
                      disabled={isDeleting}
                      className="rounded-xl bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {isDeleting ? 'Suppression...' : 'Confirmer la suppression'}
                    </button>
                  </div>
                )}

              </>
            ) : (
              <p className="text-sm text-ink">{describeEvent(event)}</p>
            )}
            {
              (!editingId && !confirmDeleteId) && <p className="mt-1 text-xs text-muted">{formatEventTime(event.created_at)}</p>
            }
          </div>
        </li>
        ))}
      </ul>
    </div>
  )
}