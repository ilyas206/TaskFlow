<?php

namespace App\Http\Controllers;

use App\Models\TaskEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TaskEventController extends Controller
{
    // Only the author can edit a comment
    public function update(Request $request, TaskEvent $event): JsonResponse
    {
        abort_unless($event->type === 'comment', 422, 'Seuls les commentaires peuvent être modifiés.');
        abort_unless($event->user_id === $request->user()->id, 403, 'Vous ne pouvez modifier que vos propres commentaires.');

        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);

        $event->update([
            'body' => trim($data['body']),
            'edited_at' => now(),
        ]);

        return response()->json($event->load('user:id,name'));
    }

    // The author can delete a comment, and so can the manager of the project
    public function destroy(Request $request, TaskEvent $event): JsonResponse
    {
        $user = $request->user();

        abort_unless($event->type === 'comment', 422, 'Seuls les commentaires peuvent être supprimés.');

        $isAuthor = $event->user_id === $user->id;
        $isProjectManager = $event->task->project->isOwnedBy($user);

        abort_unless($isAuthor || $isProjectManager, 403, 'Vous ne pouvez pas supprimer ce commentaire.');

        // Log the deletion before removing the comment. The comment's text is not kept,
        // only the author's name, so the history stays short and respectful.
        $event->task->recordEvent($user, 'comment_deleted', [
            'author' => $event->user?->name,
            'self' => $isAuthor,
        ]);

        $event->delete();

        return response()->json(['message' => 'Le commentaire a été supprimé.']);
    }
}