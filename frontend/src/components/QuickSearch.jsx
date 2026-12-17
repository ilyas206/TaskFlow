import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { FolderKanban, LoaderCircle, Search, X } from 'lucide-react'
import { projectKeys, projectsApi } from '../api/projects'
import { taskKeys, tasksApi } from '../api/tasks'
import { useAuth } from '../context/AuthContext'
import TaskDetailModal from './TaskDetailModal'

const MIN_QUERY_LENGTH = 2
const RESULT_LIMIT = 5

export default function QuickSearch() {
  const { isManager } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedTask, setSelectedTask] = useState(null)
  const [mobileTriggerContainer, setMobileTriggerContainer] = useState(null)
  const inputRef = useRef(null)
  const dialogRef = useRef(null)
  const triggerRef = useRef(null)
  const activeTriggerRef = useRef(null)

  const closeSearch = useCallback(() => {
    setIsOpen(false)
    setSearch('')
    setDebouncedSearch('')
    const trigger = activeTriggerRef.current ?? triggerRef.current
    trigger?.focus()
  }, [])

  function openSearch(event) {
    activeTriggerRef.current = event.currentTarget
    setIsOpen(true)
  }

  useEffect(() => {
    setMobileTriggerContainer(document.getElementById('mobile-quick-search-slot'))
  }, [])

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        activeTriggerRef.current = document.activeElement === document.body
          ? triggerRef.current
          : document.activeElement
        setIsOpen(true)
      }
    }

    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  useEffect(() => {
    if (!isOpen) return undefined

    inputRef.current?.focus()
    function handleDialogKeys(event) {
      if (event.key === 'Escape') {
        closeSearch()
        return
      }
      if (event.key !== 'Tab') return

      const dialog = dialogRef.current
      if (!dialog) return

      const focusableElements = Array.from(
        dialog.querySelectorAll('input:not([disabled]), button:not([disabled]), a[href]')
      ).filter((element) => element.getClientRects().length > 0)

      if (focusableElements.length === 0) {
        event.preventDefault()
        inputRef.current?.focus()
        return
      }

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]
      const activeElement = document.activeElement

      if (event.shiftKey && (activeElement === firstElement || !dialog.contains(activeElement))) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && (activeElement === lastElement || !dialog.contains(activeElement))) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    window.addEventListener('keydown', handleDialogKeys)
    return () => window.removeEventListener('keydown', handleDialogKeys)
  }, [closeSearch, isOpen])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(search.trim()), 250)
    return () => window.clearTimeout(timeoutId)
  }, [search])

  const canSearch = isOpen && debouncedSearch.length >= MIN_QUERY_LENGTH

  const projectsQuery = useQuery({
    queryKey: projectKeys.filteredList({ search: debouncedSearch, quickSearch: true }),
    queryFn: () => projectsApi.list({ search: debouncedSearch }),
    enabled: canSearch,
  })

  const managedTasksQuery = useQuery({
    queryKey: taskKeys.filteredManaged({ search: debouncedSearch, quickSearch: true }),
    queryFn: () => tasksApi.listManaged({ search: debouncedSearch }),
    enabled: canSearch && isManager,
  })

  const myTasksQuery = useQuery({
    queryKey: taskKeys.filteredMine({ search: debouncedSearch, quickSearch: true }),
    queryFn: () => tasksApi.listMine({ search: debouncedSearch }),
    enabled: canSearch && !isManager,
  })

  const tasksQuery = isManager ? managedTasksQuery : myTasksQuery
  const projects = projectsQuery.data ?? []
  const tasks = tasksQuery.data ?? []
  const isSearching = search.trim().length >= MIN_QUERY_LENGTH
    && (search.trim() !== debouncedSearch || projectsQuery.isFetching || tasksQuery.isFetching)
  const hasResults = projects.length > 0 || tasks.length > 0

  function openTask(task) {
    setSelectedTask({ id: task.id, projectId: task.project_id })
    setIsOpen(false)
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openSearch}
        aria-label="Rechercher des projets et des tâches"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? 'quick-search-dialog' : undefined}
        aria-keyshortcuts="Control+K Meta+K"
        className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-surface mb-5 text-muted lg:shadow-sm transition hover:text-ink"
      >
        <Search size={18} aria-hidden="true" />
        <span className="hidden text-sm font-medium sm:inline">Rechercher</span>
        <kbd className="hidden rounded-md bg-surface px-1.5 py-0.5 text-xs text-muted lg:inline">Ctrl/⌘ K</kbd>
      </button>

      {mobileTriggerContainer && createPortal(
        <button
          type="button"
          onClick={openSearch}
          aria-label="Rechercher des projets et des tâches"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls={isOpen ? 'quick-search-dialog' : undefined}
          aria-keyshortcuts="Control+K Meta+K"
          className="flex size-10 items-center justify-center rounded-xl text-muted transition hover:bg-surface hover:text-ink"
        >
          <Search size={18} aria-hidden="true" />
        </button>,
        mobileTriggerContainer
      )}

      {isOpen && createPortal((
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-surface/50 p-4 pt-[10vh] backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeSearch()
          }}
        >
          <section
            ref={dialogRef}
            id="quick-search-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-search-title"
            className="w-full max-w-2xl overflow-hidden rounded-2xl bg-card shadow-2xl"
          >
            <h2 id="quick-search-title" className="sr-only">Recherche rapide</h2>
            <div className="flex items-center gap-3 border-b border-surface px-4">
              <Search size={19} aria-hidden="true" className="shrink-0 text-muted" />
              <input
                ref={inputRef}
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher un projet ou une tâche..."
                aria-label="Rechercher un projet ou une tâche"
                className="min-w-0 flex-1 bg-transparent py-4 text-sm text-ink outline-none placeholder:text-muted"
              />
              <button
                type="button"
                onClick={closeSearch}
                aria-label="Fermer la recherche"
                className="rounded-lg p-2 text-muted hover:bg-surface hover:text-ink"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div
              className="max-h-[65vh] overflow-y-auto p-3"
              aria-live="polite"
              aria-busy={isSearching}
            >
              {search.trim().length < MIN_QUERY_LENGTH ? (
                <p className="px-3 py-8 text-center text-sm text-muted">
                  Saisissez au moins {MIN_QUERY_LENGTH} caractères pour rechercher.
                </p>
              ) : isSearching ? (
                <div className="flex items-center justify-center gap-2 px-3 py-8 text-sm text-muted" role="status">
                  <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                  Recherche en cours...
                </div>
              ) : (
                <>
                  {projectsQuery.isError || tasksQuery.isError ? (
                    <p role="alert" className="px-3 py-2 text-sm text-red-700">
                      Certains résultats n’ont pas pu être chargés. Réessayez dans un instant.
                    </p>
                  ) : null}

                  {projects.length > 0 && (
                    <section aria-labelledby="quick-search-projects" className="mb-3">
                      <h3 id="quick-search-projects" className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted">
                        Projets
                      </h3>
                      <ul>
                        {projects.slice(0, RESULT_LIMIT).map((project) => (
                          <li key={project.id}>
                            <Link
                              to={`/projets/${project.id}`}
                              onClick={closeSearch}
                              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-ink hover:bg-surface focus-visible:bg-surface"
                            >
                              <FolderKanban size={17} aria-hidden="true" className="shrink-0 text-brand-600" />
                              <span className="min-w-0 flex-1 truncate font-medium">{project.name}</span>
                              <span className="shrink-0 text-xs text-muted">Projet</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {tasks.length > 0 && (
                    <section aria-labelledby="quick-search-tasks">
                      <h3 id="quick-search-tasks" className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted">
                        Tâches
                      </h3>
                      <ul>
                        {tasks.slice(0, RESULT_LIMIT).map((task) => (
                          <li key={task.id}>
                            <button
                              type="button"
                              onClick={() => openTask(task)}
                              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-ink hover:bg-surface focus-visible:bg-surface"
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{task.title}</span>
                                <span className="mt-0.5 block truncate text-xs text-muted">
                                  {task.project?.name ?? 'Projet'}
                                  {task.board_column?.name ? ` · ${task.board_column.name}` : ''}
                                </span>
                              </span>
                              <span className="shrink-0 text-xs text-muted">Tâche</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {!hasResults && !projectsQuery.isError && !tasksQuery.isError && (
                    <p className="px-3 py-8 text-center text-sm text-muted">
                      Aucun projet ni tâche ne correspond à « {debouncedSearch} ».
                    </p>
                  )}
                </>
              )}
            </div>
            <div className="border-t border-surface px-4 py-2 text-xs text-muted">
              Rechercher dans les projets et les tâches auxquelles vous avez accès
            </div>
          </section>
        </div>
      ), document.body)}

      {selectedTask && createPortal(
        <TaskDetailModal
          taskId={selectedTask.id}
          projectId={selectedTask.projectId}
          onClose={() => {
            setSelectedTask(null)
            const trigger = activeTriggerRef.current ?? triggerRef.current
            trigger?.focus()
          }}
        />,
        document.body
      )}
    </>
  )
}
