<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * PBI-03: membedakan tanggapan untuk pelapor dengan memo rujukan internal konselor.
     */
    public function up(): void
    {
        Schema::table('report_responses', function (Blueprint $table) {
            $table->boolean('is_internal')->default(false)->after('message');
        });
    }

    public function down(): void
    {
        Schema::table('report_responses', function (Blueprint $table) {
            $table->dropColumn('is_internal');
        });
    }
};
