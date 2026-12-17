<?php

namespace App\Console\Commands;

use App\Models\Task;
use App\Notifications\TaskDueSoon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class SendDueSoonNotifications extends Command
{
    protected $signature = 'notifications:due-soon';

    protected $description = 'Warn assignees and project managers about tasks due within 48 hours';

    public function handle(): int
    {
        // Open tasks due within 48 hours (or already late), with their assignees and manager
        $tasks = Task::with([
                'project:id,name,manager_id,status',
                'project.manager:id,name',
                'assignees:id,name',
                'boardColumn:id,is_done',
            ])
            ->whereHas('boardColumn', fn ($c) => $c->where('is_done', false))
            ->whereHas('project', fn ($project) => $project->where('status', '!=', 'completed'))
            ->whereNotNull('due_date')
            ->whereDate('due_date', '<=', now()->addDays(2)->toDateString())
            ->get();

        if ($tasks->isEmpty()) {
            $this->info('No tasks due soon.');

            return self::SUCCESS;
        }

        // One query: every due-soon warning that already exists for these tasks.
        // Each is stored as "userId|taskId|date", so checking is a lookup, not a query.
        $taskIds = $tasks->pluck('id')->map(fn ($id) => (string) $id)->all();

        $sent = [];
        DB::table('notifications')
            ->where('type', TaskDueSoon::class)
            ->whereIn('data->task_id', $taskIds)
            ->get(['notifiable_id', 'data'])
            ->each(function ($row) use (&$sent) {
                $data = json_decode($row->data, true);
                $sent[$row->notifiable_id.'|'.($data['task_id'] ?? '').'|'.($data['due_date'] ?? '')] = true;
            });

        $created = 0;

        foreach ($tasks as $task) {
            $date = $task->due_date->toDateString();

            // Recipients: the assignees and the project manager, each once
            $recipients = $task->assignees
                ->push($task->project->manager)
                ->filter()
                ->unique('id');

            foreach ($recipients as $user) {
                $key = $user->id.'|'.$task->id.'|'.$date;

                if (isset($sent[$key])) {
                    continue;
                }

                $user->notify(new TaskDueSoon($task));
                $sent[$key] = true;
                $created++;
            }
        }

        $this->info("Due-soon warnings created: {$created}.");

        return self::SUCCESS;
    }
}