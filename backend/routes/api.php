<?php

use App\Http\Controllers\Api\AnnouncementController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CounselingBookingController; // [PBI-18]
use App\Http\Controllers\Api\CounselingNoteController; // [PBI-17]
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\ArticleController;
use App\Http\Controllers\Api\EmergencyContactController;
use App\Http\Controllers\Api\HasilKuisController;
use App\Http\Controllers\Api\MoodController; // [PBI-16 CREATE]
use App\Http\Controllers\Api\SoalKuisController;
use Illuminate\Support\Facades\Route;

// Public routes
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/articles', [ArticleController::class, 'index']);
Route::post('/reports', [ReportController::class, 'store']);
Route::get('/reports/track/{code}', [ReportController::class, 'track']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/emergency-contacts', [EmergencyContactController::class, 'index']);
Route::get('/announcements/active', [AnnouncementController::class, 'active']);
Route::get('/kuis/soal', [SoalKuisController::class, 'publicIndex']);
Route::post('/kuis/submit', [HasilKuisController::class, 'submit']);

// [PBI-16 CREATE] Public mood routes
Route::get('/mood-options', [MoodController::class, 'publicIndex']);   // Ambil opsi aktif untuk beranda
Route::post('/mood-logs', [MoodController::class, 'log']);             // Log anonim setiap klik mood siswa

// [PBI-18 CRU] Public counseling booking routes (siswa / pengguna umum)
Route::get('/counselors', [CounselingBookingController::class, 'counselors']);
Route::post('/bookings', [CounselingBookingController::class, 'store']);
Route::get('/bookings', [CounselingBookingController::class, 'publicList']);
Route::get('/bookings/{identifier}', [CounselingBookingController::class, 'show']);
Route::put('/bookings/{identifier}/cancel', [CounselingBookingController::class, 'cancel']);

// Protected routes (staff only)
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/dashboard/reports', [ReportController::class, 'index']);
    Route::put('/reports/{report}/status', [ReportController::class, 'updateStatus']);
    Route::post('/reports/{report}/respond', [ReportController::class, 'respond']);

    // [PBI-16 CRUD] Admin: Kelola Opsi Mood & Statistik Agregat
    Route::get('/admin/mood-options', [MoodController::class, 'index']);
    Route::post('/admin/mood-options', [MoodController::class, 'store']);
    Route::put('/admin/mood-options/{moodOption}', [MoodController::class, 'update']);
    Route::delete('/admin/mood-options/{moodOption}', [MoodController::class, 'destroy']);
    Route::get('/admin/mood-stats', [MoodController::class, 'stats']);

    // [PBI-17 CRU] Catatan / Rekam Hasil Konseling (tanpa edit konten asli & tanpa delete)
    Route::get('/counseling-notes', [CounselingNoteController::class, 'index']);
    Route::post('/counseling-notes', [CounselingNoteController::class, 'store']);
    Route::get('/counseling-notes/{counselingNote}', [CounselingNoteController::class, 'show']);
    Route::post('/counseling-notes/{counselingNote}/addendum', [CounselingNoteController::class, 'addendum']);

    // [PBI-18 READ & UPDATE] Staff: daftar, status, konfirmasi & reschedule booking konseling
    Route::get('/admin/bookings', [CounselingBookingController::class, 'index']);
    Route::put('/admin/bookings/{counselingBooking}', [CounselingBookingController::class, 'update']);

    // CRUD soal kuis (PBI 13)
    Route::get('/admin/soal-kuis', [SoalKuisController::class, 'index']);
    Route::post('/admin/soal-kuis', [SoalKuisController::class, 'store']);
    Route::patch('/admin/soal-kuis/{soalKuis}', [SoalKuisController::class, 'update']);
    Route::delete('/admin/soal-kuis/{soalKuis}', [SoalKuisController::class, 'destroy']);

    // Riwayat & Statistik Hasil Kuis (PBI 14)
    Route::get('/admin/hasil-kuis/statistik', [HasilKuisController::class, 'statistik']);
    Route::patch('/admin/hasil-kuis/{hasilKuis}', [HasilKuisController::class, 'update']);
    Route::delete('/admin/hasil-kuis', [HasilKuisController::class, 'destroyBefore']);
});

// Admin announcement management
Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    Route::get('/announcements', [AnnouncementController::class, 'index']);
    Route::post('/announcements', [AnnouncementController::class, 'store']);
    Route::put('/announcements/{id}', [AnnouncementController::class, 'update']);
    Route::delete('/announcements/{id}', [AnnouncementController::class, 'destroy']);
});
