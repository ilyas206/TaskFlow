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
  canModerate,
  onUpdateComment,
  onDeleteComment,
}) {
  const { user } = useAuth()
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')

  async function handleSave(eventId) {
    setError('')
    try {
      await onUpdateComment(eventId, draft.trim())
      setEditingId(null)
    } catch (requestError) {
      setError(getFieldError(requestError, 'body'))
    }
  }

  if (isPending) {
    return <div className="flex min-h-72 flex-1 items-center justify-center"><Loader /></div>
  }
  if (isError) return null
  if (events.length === 0) return <p className="flex min-h-72 flex-1 items-center justify-center text-sm text-muted">Aucune activité pour le moment.</p>

  return (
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
                    {editingId !== event.id && event.user_id === user?.id && (
                        <button
                        type="button"
                        onClick={() => {
                            setDraft(event.body)
                            setError('')
                            setEditingId(event.id)
                        }}
                        title="Modifier"
                        aria-label="Modifier le commentaire"
                        className="text-brand-600 hover:text-brand-700"
                        >
                        <Pencil size={14} aria-hidden="true" />
                        </button>
                    )}
                    {editingId !== event.id && (event.user_id === user?.id || canModerate) && (
                        <button
                            type="button"
                            onClick={() => onDeleteComment(event.id)}
                            title="Supprimer"
                            aria-label="Supprimer le commentaire"
                            className="text-red-600 hover:text-red-700"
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
                      className="rounded-xl border border-gray-200 bg-card px-4 py-3 text-sm outline-none focus:border-brand-500"
                    />
                    {error && <p className="text-xs text-red-600 sm:text-sm">{error}</p>}
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setError('')
                          setEditingId(null)
                        }}
                        className="rounded-xl px-3 py-1.5 text-sm font-semibold text-muted hover:bg-surface"
                      >
                        Annuler
                      </button>
                      <button
                        onClick={() => handleSave(event.id)}
                        disabled={!draft.trim()}
                        className="rounded-xl bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                      >
                        Enregistrer
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 whitespace-pre-line rounded-2xl bg-card px-4 py-3 text-sm text-ink">
                    {event.body}
                  </p>
                )}

              </>
            ) : (
              <p className="text-sm text-ink">{describeEvent(event)}</p>
            )}
            {
              !editingId && <p className="mt-1 text-xs text-muted">{formatEventTime(event.created_at)}</p>
            }
          </div>
        </li>
      ))}
    </ul>
  )
}