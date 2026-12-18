<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('counseling_bookings', function (Blueprint $table) {
            // [PBI-18] Field tambahan sesuai PRD Modul 6: kode booking unik, mode sesi, preferensi konselor
            $table->string('booking_code', 12)->nullable()->unique()->after('id');
            $table->string('session_mode', 60)->default('Daring Anonim (Chat/Audio Call)')->after('student_contact');
            $table->foreignId('preferred_counselor_id')->nullable()->after('session_mode')->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('counseling_bookings', function (Blueprint $table) {
            $table->dropForeign(['preferred_counselor_id']);
            $table->dropColumn(['booking_code', 'session_mode', 'preferred_counselor_id']);
        });
    }
};
