<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->index('project_id');
            $table->index('board_column_id');
        });

        // The unique (task_id, user_id) index already covers task_id.
        // user_id needs its own index for "my tasks" and the employee dashboard.
        Schema::table('task_user', function (Blueprint $table) {
            $table->index('user_id');
        });

        // Same for project membership: user_id is used by "my projects"
        Schema::table('project_user', function (Blueprint $table) {
            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropIndex(['project_id']);
            $table->dropIndex(['board_column_id']);
        });

        Schema::table('task_user', function (Blueprint $table) {
            $table->dropIndex(['user_id']);
        });

        Schema::table('project_user', function (Blueprint $table) {
            $table->dropIndex(['user_id']);
        });
    }
};