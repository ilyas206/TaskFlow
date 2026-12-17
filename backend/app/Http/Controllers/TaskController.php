<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Notifications\TaskAssigned;
use App\Notifications\TaskDueChanged;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;

class TaskController extends Controller
{
    public function index(Request $request, Project $project): JsonResponse
    {
        $user = $request->user();
        abort_unless(
            $project->isOwnedBy($user) || $project->hasMember($user),
            403,
            "Vous n'avez pas accès à ce projet."
        );

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'assignee' => [
                'nullable',
                'integer',
                Rule::exists('project_user', 'user_id')->where('project_id', $project->id),
            ],
            'priority' => ['nullable', Rule::in(['low', 'medium', 'high'])],
            'board_column_id' => [
                'nullable',
                'integer',
                Rule::exists('board_columns', 'id')->where('project_id', $project->id),
            ],
            'due_date' => ['nullable', Rule::in(['overdue', 'upcoming', 'none'])],
            'status' => ['nullable', Rule::in(['not_started', 'in_progress', 'done', 'overdue'])],
        ]);

        $tasksQuery = $project->tasks()
            ->with([
                'project:id,status',
                'assignees:id,name,email',
                'boardColumn:id,name,position,is_done',
            ])
            ->orderBy('due_date');

        if (!empty($filters['assignee'])) {
            $tasksQuery->whereHas(
                'assignees',
                fn ($assigneeQuery) => $assigneeQuery->whereKey($filters['assignee'])
            );
        }

        if (!empty($filters['board_column_id'])) {
            $tasksQuery->where('board_column_id', $filters['board_column_id']);
        }

        $this->applyTaskFilters($tasksQuery, $filters, $project);

        if (!empty($filters['due_date'])) {
            $today = now()->toDateString();

            if ($filters['due_date'] === 'overdue') {
                $tasksQuery
                    ->whereNotNull('due_date')
                    ->whereDate('due_date', '<', $today)
                    ->whereHas('boardColumn', fn ($columnQuery) => $columnQuery->where('is_done', false))
                    ->whereHas('project', fn ($projectQuery) => $projectQuery->where('status', '!=', 'completed'));
            } elseif ($filters['due_date'] === 'upcoming') {
                $tasksQuery
                    ->whereNotNull('due_date')
                    ->whereDate('due_date', '>=', $today)
                    ->whereHas('boardColumn', fn ($columnQuery) => $columnQuery->where('is_done', false));
            } else {
                $tasksQuery->whereNull('due_date');
            }
        }

        $tasks = $tasksQuery->get();

        return response()->json($tasks);
    }

    // Tasks where the logged-in user is one of the assignees
    public function myTasks(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'priority' => ['nullable', Rule::in(['low', 'medium', 'high'])],
            'status' => ['nullable', Rule::in(['not_started', 'in_progress', 'done', 'overdue'])],
        ]);

        $tasksQuery = Task::with([
                'project:id,name,status',
                'boardColumn:id,name,position,is_done',
                'assignees:id,name,email',
            ])
            ->whereHas('assignees', fn ($q) => $q->whereKey($request->user()->id));

        $this->applyTaskFilters($tasksQuery, $filters);
        $tasks = $tasksQuery->orderBy('due_date')->get();

        return response()->json($tasks);
    }

    // Tasks belonging to every project managed by the logged-in manager.
    public function managedTasks(Request $request): JsonResponse
    {
        abort_unless($request->user()->isManager(), 403, 'Cette action est réservée aux responsables de projet.');

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'priority' => ['nullable', Rule::in(['low', 'medium', 'high'])],
            'status' => ['nullable', Rule::in(['not_started', 'in_progress', 'done', 'overdue'])],
        ]);

        $tasksQuery = Task::with([
                'project:id,name,status',
                'boardColumn:id,name,position,is_done',
                'assignees:id,name,email',
            ])
            ->whereHas('project', fn ($projectQuery) => $projectQuery->where(
                'manager_id',
                $request->user()->id
            ));

        $this->applyTaskFilters($tasksQuery, $filters);
        $tasks = $tasksQuery->orderBy('due_date')->get();

        return response()->json($tasks);
    }

    public function store(Request $request, Project $project): JsonResponse
    {
        abort_unless($project->isOwnedBy($request->user()), 403, 'Seul le responsable du projet peut effectuer cette action.');

        $data = $request->validate($this->rules($project, creating: true));

        $assigneeIds = array_unique($data['assignee_ids'] ?? []);
        unset($data['assignee_ids']);

        // Without a chosen column, the task starts in the first column of the board
        $data['board_column_id'] ??= $project->boardColumns()->value('id');
        if ($data['board_column_id'] === null) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'board_column_id' => ['Ajoutez une colonne au tableau avant de créer une tâche.'],
            ]);
        }

        $data['project_id'] = $project->id;
        $task = new Task($data);
        $this->ensureValidDates($task);

        DB::transaction(function () use ($task, $assigneeIds) {
            $task->save();
            $task->assignees()->sync($assigneeIds);
        });

        $actor = $request->user();
        $task->recordEvent($actor, 'created');
        $this->logAssignments($task, $actor, array_map('intval', $assigneeIds), []);

        // Every assignee of a new task is notified
        $this->notifyAssignees($task, $request->user(), $assigneeIds);

        return response()->json($this->withRelations($task), 201);
    }

    public function show(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();
        abort_unless(
            $task->project->isOwnedBy($user) || $task->project->hasMember($user),
            403,
            "Vous n'avez pas accès à cette tâche."
        );

        return response()->json($this->withRelations(
            $task->load('project:id,name,manager_id,status', 'project.manager:id,name')
        ));
    }

    public function update(Request $request, Task $task): JsonResponse
    {
        abort_unless($task->project->isOwnedBy($request->user()), 403, 'Seul le responsable du projet peut effectuer cette action.');

        $data = $request->validate($this->rules($task->project, creating: false));

        // Only sync assignees when the request includes the field
        $assigneeIds = array_key_exists('assignee_ids', $data)
            ? array_unique($data['assignee_ids'] ?? [])
            : null;
        unset($data['assignee_ids']);

        // Remember who was already assigned, so only the newly added people are notified
        $previousIds = $task->assignees()->pluck('users.id')->all();

        $previousDueDate = $task->due_date?->toDateString();

        $fromColumn = $task->boardColumn()->first();

        $task->fill($data);
        $this->ensureValidDates($task);

        DB::transaction(function () use ($task, $assigneeIds) {
            $task->save();
            if ($assigneeIds !== null) {
                $task->assignees()->sync($assigneeIds);
            }
        });

        if ($assigneeIds !== null) {
            $this->notifyAssignees($task, $request->user(), array_diff($assigneeIds, $previousIds));
        }

        if ($previousDueDate !== $task->due_date?->toDateString()) {
            $this->notifyDueDateChanged($task, $request->user());
        }

        $actor = $request->user();

        if ($assigneeIds !== null) {
            $this->logAssignments(
                $task,
                $actor,
                array_map('intval', array_values(array_diff($assigneeIds, $previousIds))),
                array_map('intval', array_values(array_diff($previousIds, $assigneeIds)))
            );
        }

        // A column change made through the edit form is logged as a move too
        $toColumn = $task->boardColumn()->first();
        if ($fromColumn?->id !== $toColumn?->id) {
            $task->recordEvent($actor, 'moved', [
                'from' => $fromColumn?->name,
                'to' => $toColumn?->name,
            ]);
        }

        // Due-date changes are logged too, including when the date is removed
        $newDueDate = $task->due_date?->toDateString();
        if ($previousDueDate !== $newDueDate) {
            $task->recordEvent($actor, 'due_changed', [
                'from' => $previousDueDate,
                'to' => $newDueDate,
            ]);
        }

        return response()->json($this->withRelations($task));
    }

    // Moving a task to another column. Managers and assignees can do this.
    public function move(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();
        abort_unless(
            $task->project->isOwnedBy($user) || $task->isAssignedTo($user),
            403,
            "Vous n'êtes pas autorisé à déplacer cette tâche."
        );

        $data = $request->validate([
            'board_column_id' => [
                'required',
                Rule::exists('board_columns', 'id')->where('project_id', $task->project_id),
            ],
        ]);

        $fromColumn = $task->boardColumn()->first();
        $task->update($data);
        $toColumn = $task->boardColumn()->first();

        if ($fromColumn?->id !== $toColumn?->id) {
            $task->recordEvent($user, 'moved', [
                'from' => $fromColumn?->name,
                'to' => $toColumn?->name,
            ]);
        }

        return response()->json($this->withRelations($task));
    }

    // The activity of a task: visible to the project's manager and members
    public function events(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();
        abort_unless(
            $task->project->isOwnedBy($user) || $task->project->hasMember($user),
            403,
            "Vous n'avez pas accès à cette tâche."
        );

        return response()->json($task->events()->with('user:id,name')->limit(100)->get());
    }

    // Comments: only the project's manager and the task's assignees
    public function comment(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();
        abort_unless(
            $task->project->isOwnedBy($user) || $task->isAssignedTo($user),
            403,
            'Seuls le responsable du projet et les employés assignés peuvent commenter.'
        );

        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);

        $event = $task->recordEvent($user, 'comment', [], trim($data['body']));

        return response()->json($event->load('user:id,name'), 201);
    }

    // Writes one history entry per added or removed assignee
    private function logAssignments(Task $task, User $actor, array $added, array $removed): void
    {
        $users = User::whereIn('id', array_merge($added, $removed))
            ->get(['id', 'name'])
            ->keyBy('id');

        foreach ($added as $id) {
            if ($user = $users->get($id)) {
                $task->recordEvent($actor, 'assigned', ['user_id' => $user->id, 'name' => $user->name]);
            }
        }

        foreach ($removed as $id) {
            if ($user = $users->get($id)) {
                $task->recordEvent($actor, 'unassigned', ['user_id' => $user->id, 'name' => $user->name]);
            }
        }
    }

    public function destroy(Request $request, Task $task): JsonResponse
    {
        abort_unless($task->project->isOwnedBy($request->user()), 403, 'Seul le responsable du projet peut effectuer cette action.');

        $task->delete();

        return response()->json(['message' => 'La tâche a été supprimée.']);
    }

    private function applyTaskFilters(Builder|Relation $tasksQuery, array $filters, ?Project $project = null): void
    {
        $search = trim($filters['search'] ?? '');
        if ($search !== '') {
            $searchMatchesProjectName = $project !== null
                && str_contains(mb_strtolower($project->name), mb_strtolower($search));

            if (! $searchMatchesProjectName) {
                $tasksQuery->where(function ($searchQuery) use ($search, $project) {
                    $searchQuery
                        ->whereRaw('LOWER(title) LIKE ?', ['%' . mb_strtolower($search) . '%'])
                        ->orWhereRaw('LOWER(description) LIKE ?', ['%' . mb_strtolower($search) . '%']);

                    if ($project === null) {
                        $searchQuery->orWhereHas(
                            'project',
                            fn ($projectQuery) => $projectQuery
                                ->whereRaw('LOWER(name) LIKE ?', ['%' . mb_strtolower($search) . '%'])
                        );
                    }
                });
            }
        }

        if (! empty($filters['priority'])) {
            $tasksQuery->where('priority', $filters['priority']);
        }

        if (($filters['status'] ?? '') === 'overdue') {
            $tasksQuery
                ->whereNotNull('due_date')
                ->whereDate('due_date', '<', now()->toDateString())
                ->whereHas('boardColumn', fn ($columnQuery) => $columnQuery->where('is_done', false))
                ->whereHas('project', fn ($projectQuery) => $projectQuery->where('status', '!=', 'completed'));
        } elseif (($filters['status'] ?? '') === 'in_progress') {
            $tasksQuery
                ->whereHas('boardColumn', function ($columnQuery) {
                    $columnQuery
                        ->where('is_done', false)
                        ->where('position', '!=', 1);
                });
        } elseif (($filters['status'] ?? '') === 'not_started') {
            $tasksQuery->whereHas('boardColumn', fn ($columnQuery) =>
                $columnQuery->where('is_done', false)->where('position', 1)
            );
        } elseif (($filters['status'] ?? '') === 'done') {
            $tasksQuery->whereHas('boardColumn', fn ($columnQuery) => $columnQuery->where('is_done', true));
        }
    }

    // Validation shared by create and update.
    // Create requires a title, update only validates the fields it receives.
    private function rules(Project $project, bool $creating): array
    {
        return [
            'title' => array_merge($creating ? ['required'] : ['sometimes', 'required'], ['string', 'max:255']),
            'description' => ['nullable', 'string'],
            'board_column_id' => array_merge(
                $creating ? ['nullable'] : ['sometimes', 'required'],
                [Rule::exists('board_columns', 'id')->where('project_id', $project->id)]
            ),
            // Every assignee must be a current member of the project
            'assignee_ids' => ['nullable', 'array'],
            'assignee_ids.*' => [
                'integer',
                Rule::exists('project_user', 'user_id')->where('project_id', $project->id),
            ],
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high'])],
            'start_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date'],
        ];
    }

    private function withRelations(Task $task): Task
    {
        $task->load([
            'assignees:id,name,email',
            'boardColumn:id,name,position,is_done',
        ]);

        return $task->loadMissing('project:id,status');
    }

    private function ensureValidDates(Task $task): void
    {
        if ($task->start_date && $task->due_date && $task->due_date->lt($task->start_date)) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'due_date' => ["La date d'échéance doit être égale ou postérieure à la date de début."],
            ]);
        }
    }

    // Notifies the given users, except the manager who made the change
    private function notifyAssignees(Task $task, User $actor, array $userIds): void
    {
        if (empty($userIds)) {
            return;
        }

        $task->loadMissing('project:id,name,status');

        User::whereIn('id', $userIds)
            ->where('id', '!=', $actor->id)
            ->get()
            ->each(fn (User $user) => $user->notify(new TaskAssigned($task)));
    }

    // Notifies every current assignee except the manager who changed the date
    private function notifyDueDateChanged(Task $task, User $actor): void
    {
        $task->load(['project:id,name,status', 'assignees:id,name,email']);

        $task->assignees
            ->reject(fn (User $user) => $user->id === $actor->id)
            ->each(fn (User $user) => $user->notify(new TaskDueChanged($task)));
    }
}