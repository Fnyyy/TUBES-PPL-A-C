<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('counseling_bookings', function (Blueprint $table) {
            $table->id();
            $table->string('student_name');
            $table->string('student_contact')->nullable();
            $table->date('requested_date');
            $table->string('requested_slot');              // Misal: "08:00–09:00"
            $table->text('notes')->nullable();             // Alasan/keterangan dari siswa
            $table->enum('status', ['Menunggu', 'Dikonfirmasi', 'Selesai', 'Dibatalkan'])
                  ->default('Menunggu');
            $table->date('confirmed_date')->nullable();    // Jika di-reschedule
            $table->string('confirmed_slot')->nullable();
            $table->text('staff_notes')->nullable();       // Catatan staff saat respons
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('counseling_bookings');
    }
};

