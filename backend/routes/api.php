<?php

use App\Http\Controllers\Api\ActivityLogController;
use App\Http\Controllers\Api\AnnouncementController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CounselorController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\ArticleController;
use App\Http\Controllers\Api\EmergencyContactController;
use App\Http\Controllers\Api\HasilKuisController;
use App\Http\Controllers\Api\InstitutionController;
use App\Http\Controllers\Api\MoodController; // [PBI-16 CREATE]
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\SoalKuisController;
use App\Http\Controllers\Api\TestimonialController;
use App\Http\Middleware\SetTestimonialDatabaseTimezone;
use Illuminate\Support\Facades\Route;

// Public routes
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/articles', [ArticleController::class, 'index']);
Route::post('/reports', [ReportController::class, 'store']);
Route::get('/reports/track/{code}', [ReportController::class, 'track']);
Route::get('/institutions', [InstitutionController::class, 'publicIndex']); // PBI-01: pilihan sekolah mitra
Route::post('/login', [AuthController::class, 'login']);
Route::get('/emergency-contacts', [EmergencyContactController::class, 'index']);
Route::get('/announcements/active', [AnnouncementController::class, 'active']);
Route::get('/testimonials', [TestimonialController::class, 'publicIndex'])
    ->middleware(SetTestimonialDatabaseTimezone::class);
Route::get('/kuis/soal', [SoalKuisController::class, 'publicIndex']);
Route::post('/kuis/submit', [HasilKuisController::class, 'submit']);

// [PBI-16 CREATE] Public mood routes
Route::get('/mood-options', [MoodController::class, 'publicIndex']);   // Ambil opsi aktif untuk beranda
Route::post('/mood-logs', [MoodController::class, 'log']);             // Log anonim setiap klik mood siswa

// Protected routes (staff only)
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // PBI-08: Hak akses laporan
    Route::get('/dashboard/reports', [ReportController::class, 'index'])
        ->middleware('permission:reports.public.view,reports.school.view');

    // PBI-01: ringkasan statistik laporan (terbatas sesuai role)
    Route::get('/dashboard/reports/summary', [ReportController::class, 'summary'])
        ->middleware('permission:reports.public.view,reports.school.view');

    // PBI-03: detail laporan + riwayat tanggapan untuk konselor
    Route::get('/reports/{report}', [ReportController::class, 'show'])
        ->whereNumber('report')
        ->middleware('permission:reports.public.view,reports.school.view');

    // PBI-02: lihat bukti laporan secara aman
    Route::get('/reports/{report}/evidence', [ReportController::class, 'evidence'])
        ->middleware('permission:reports.public.view,reports.school.view');

    Route::put('/reports/{report}/status', [ReportController::class, 'updateStatus'])
        ->middleware('permission:reports.public.manage,reports.school.manage');

    Route::post('/reports/{report}/respond', [ReportController::class, 'respond'])
        ->middleware('permission:reports.public.manage,reports.school.manage');

    // PBI-20: CRUD Testimoni / Cerita Keberhasilan (Staff)
    Route::middleware(SetTestimonialDatabaseTimezone::class)->group(function () {
        Route::get('/staff/testimonials', [TestimonialController::class, 'index']);
        Route::post('/staff/testimonials', [TestimonialController::class, 'store']);
        Route::put('/staff/testimonials/{id}', [TestimonialController::class, 'update'])->whereNumber('id');
        Route::delete('/staff/testimonials/trash', [TestimonialController::class, 'emptyTrash']);
        Route::delete('/staff/testimonials/{id}', [TestimonialController::class, 'destroy'])->whereNumber('id');
        Route::delete('/staff/testimonials/{id}/permanent', [TestimonialController::class, 'forceDestroy'])->whereNumber('id');
        Route::post('/staff/testimonials/{id}/restore', [TestimonialController::class, 'restore'])->whereNumber('id');
    });

    // [PBI-16 CRUD] Admin: Kelola Opsi Mood & Statistik Agregat
    Route::get('/admin/mood-options', [MoodController::class, 'index']);
    Route::post('/admin/mood-options', [MoodController::class, 'store']);
    Route::put('/admin/mood-options/{moodOption}', [MoodController::class, 'update']);
    Route::delete('/admin/mood-options/{moodOption}', [MoodController::class, 'destroy']);
    Route::get('/admin/mood-stats', [MoodController::class, 'stats']);

    // CRUD soal kuis (PBI 13)
    Route::get('/admin/soal-kuis', [SoalKuisController::class, 'index']);
    Route::post('/admin/soal-kuis', [SoalKuisController::class, 'store']);
    Route::patch('/admin/soal-kuis/{soalKuis}', [SoalKuisController::class, 'update']);
    Route::delete('/admin/soal-kuis/{soalKuis}', [SoalKuisController::class, 'destroy']);

    // Riwayat & Statistik Hasil Kuis (PBI 14)
    Route::get('/admin/hasil-kuis/statistik', [HasilKuisController::class, 'statistik']);
    Route::patch('/admin/hasil-kuis/{hasilKuis}', [HasilKuisController::class, 'update']);
    Route::delete('/admin/hasil-kuis', [HasilKuisController::class, 'destroyBefore']);

    // PBI-07: CRUD Akun Konselor dan Staf Mitra
    // Hanya Super Admin yang mempunyai accounts.manage.
    Route::middleware('permission:accounts.manage')->group(function () {
        Route::get('/v1/counselors', [CounselorController::class, 'index']);
        Route::post('/v1/counselors', [CounselorController::class, 'store']);
        Route::get('/v1/counselors/{id}', [CounselorController::class, 'show']);
        Route::put('/v1/counselors/{id}', [CounselorController::class, 'update']);
        Route::delete('/v1/counselors/{id}', [CounselorController::class, 'destroy']);
        Route::patch('/v1/counselors/{id}/availability', [CounselorController::class, 'updateAvailability']);
    });

    // Manajemen institusi mitra (CRUD, nonaktif secara soft).
    Route::middleware('permission:institutions.manage')->group(function () {
        Route::get('/v1/institutions', [InstitutionController::class, 'index']);
        Route::post('/v1/institutions', [InstitutionController::class, 'store']);
        Route::put('/v1/institutions/{id}', [InstitutionController::class, 'update']);
        Route::patch('/v1/institutions/{id}/deactivate', [InstitutionController::class, 'deactivate']);
    });

    // PBI-08: Manajemen Role dan Hak Akses
    // Hanya pengguna dengan permission roles.manage yang dapat mengakses.
    Route::middleware('permission:roles.manage')->group(function () {
        Route::get('/v1/roles', [RoleController::class, 'index']);

        Route::put('/v1/roles/{id}/permissions', [
            RoleController::class,
            'updatePermissions'
        ]);

        // PBI-09: Riwayat Aktivitas
        Route::middleware('permission:activity_logs.view')->group(function () {
            Route::get('/v1/activity-logs', [ActivityLogController::class, 'index']);
        });
    });
});

// Admin announcement management
Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    Route::get('/announcements', [AnnouncementController::class, 'index']);
    Route::post('/announcements', [AnnouncementController::class, 'store']);
    Route::put('/announcements/{id}', [AnnouncementController::class, 'update']);
    Route::delete('/announcements/{id}', [AnnouncementController::class, 'destroy']);
});
