<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One table for both comments and history entries, ordered by time
        Schema::create('task_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained()->cascadeOnDelete();
            // Kept when a user is deleted, so the history stays readable
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            // created, moved, assigned, unassigned, comment
            $table->string('type', 30);
            // The comment text, used only for type "comment"
            $table->text('body')->nullable();
            // Names at the time of the event, so the history stays accurate after renames
            $table->json('data')->nullable();
            $table->timestamps();

            $table->index(['task_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task_events');
    }
};