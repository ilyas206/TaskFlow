import { Eye, Play, Square, SquareKanban } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate } from "../lib/format";
import { useState } from "react";
import TaskDetailModal from "./TaskDetailModal";

export default function TaskEntity({task}){

    const [openTask, setOpenTask] = useState(null)

    return(
        <>
            <li key={task.id} className="min-w-0 rounded-2xl border border-brand-100 bg-card p-4 shadow-sm">
                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => setOpenTask({ id: task.id, projectId: task.project_id })}
                        className="block max-w-full truncate text-left font-semibold text-ink hover:text-brand-600"
                    >
                        {task.title}
                    </button>
                    <button
                        type="button"
                        onClick={() => setOpenTask({ id: task.id, projectId: task.project_id })}
                        aria-label={`Ouvrir les détails de ${task.title}`}
                        className="shrink-0 rounded-lg p-2 text-muted hover:bg-brand-50 hover:text-brand-600"
                        >
                        <Eye size={17} aria-hidden="true" />
                    </button>
                </div>
                {task.project && 
                    <Link
                        to={`/projets/${task.project_id}`}
                        className="mt-1 inline-block max-w-full truncate text-xs text-muted hover:text-brand-600"
                    >
                        {task.project.name}
                    </Link>
                }
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {task.board_column?.name && (
                    <span
                        title="Colonne de la tâche"
                        className="relative col-span-1 block w-full min-w-0 rounded-lg bg-brand-50 px-2.5 py-1 text-xs text-brand-700 sm:col-span-2"
                    >
                        <SquareKanban className="absolute left-2.5 top-1/2 -translate-y-1/2" size={13} aria-hidden="true" />
                        <span className="block w-full truncate px-4 text-center font-semibold">{task.board_column.name}</span>
                    </span>
                    )}
                    {task.start_date && (
                        <span
                            title="Date de début de la tâche"
                            className={`${task.due_date ? '' : 'sm:col-span-2'} relative block w-full min-w-0 rounded-lg bg-green-50 px-2.5 py-1 text-xs text-green-700`}
                        >
                            <Play className="absolute left-2.5 top-1/2 -translate-y-1/2" size={13} aria-hidden="true" />
                            <span className="block w-full truncate px-4 text-center font-semibold">
                                {formatDate(task.start_date)}
                            </span>
                        </span>
                    )}
                    {task.due_date && (
                        <span
                            title="Date de fin prévue de la tâche"
                            className={`${task.start_date ? '' : 'sm:col-span-2'} relative block w-full min-w-0 rounded-lg px-2.5 py-1 text-xs ${task.is_overdue ? 'bg-red-50 text-red-700' : 'bg-yellow-50 text-yellow-700'}`}
                        >
                            <Square className="absolute left-2.5 top-1/2 -translate-y-1/2" size={13} aria-hidden="true" />
                            <span className="block w-full truncate px-4 text-center font-semibold">
                                {formatDate(task.due_date)}{task.is_overdue && ' · En retard'}
                            </span>
                        </span>
                    )}
                </div>
            </li>

            {openTask && (
                <TaskDetailModal
                    taskId={openTask.id}
                    projectId={openTask.projectId}
                    onClose={() => setOpenTask(null)}
                />
            )}
        </> 
    )
}