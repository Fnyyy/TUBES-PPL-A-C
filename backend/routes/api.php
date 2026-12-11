<?php

use App\Http\Controllers\Api\ActivityLogController;
use App\Http\Controllers\Api\AnnouncementController;
use App\Http\Controllers\Api\ArticleController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CounselorController;
use App\Http\Controllers\Api\EmergencyContactController;
use App\Http\Controllers\Api\HasilKuisController;
use App\Http\Controllers\Api\MoodController;
use App\Http\Controllers\Api\PeerSupporterController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\SoalKuisController;
use App\Http\Controllers\Api\SeverityLevelController;
use App\Http\Controllers\Api\TagController;
use App\Http\Controllers\Api\InstitutionController;
use App\Http\Controllers\Api\MoodController;
use Illuminate\Support\Facades\Route;

// ==========================================
// PUBLIC ROUTES
// ==========================================

Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/articles', [ArticleController::class, 'index']);
Route::post('/reports', [ReportController::class, 'store']);
Route::get('/reports/track/{code}', [ReportController::class, 'track']);
Route::get('/institutions', [InstitutionController::class, 'publicIndex']); // PBI-01: pilihan sekolah mitra
Route::post('/login', [AuthController::class, 'login']);
Route::get('/emergency-contacts', [EmergencyContactController::class, 'index']);

// PBI-22: Pendaftaran Peer Supporter
Route::post('/v1/peer-supporters', [PeerSupporterController::class, 'store']);

// ==========================================
// PROTECTED ROUTES
// ==========================================

Route::middleware('auth:sanctum')->group(function () {

    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // PBI-08: Hak akses laporan
    Route::get('/dashboard/reports', [ReportController::class, 'index'])
        ->middleware('permission:reports.public.view,reports.school.view');

    // PBI-01: ringkasan statistik laporan (terbatas sesuai role)
    Route::get('/dashboard/reports/summary', [ReportController::class, 'summary'])
        ->middleware('permission:reports.public.view,reports.school.view');

    // PBI-01: ekspor CSV laporan sesuai filter aktif (terbatas sesuai role)
    Route::get('/dashboard/reports/export', [ReportController::class, 'export'])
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

    // PBI-16: Kelola Opsi Mood & Statistik
    Route::get('/admin/mood-options', [MoodController::class, 'index']);
    Route::post('/admin/mood-options', [MoodController::class, 'store']);
    Route::put('/admin/mood-options/{moodOption}', [MoodController::class, 'update']);
    Route::delete('/admin/mood-options/{moodOption}', [MoodController::class, 'destroy']);
    Route::get('/admin/mood-stats', [MoodController::class, 'stats']);

    // PBI-13: CRUD Soal Kuis
    Route::get('/admin/soal-kuis', [SoalKuisController::class, 'index']);
    Route::post('/admin/soal-kuis', [SoalKuisController::class, 'store']);
    Route::patch('/admin/soal-kuis/{soalKuis}', [SoalKuisController::class, 'update']);
    Route::delete('/admin/soal-kuis/{soalKuis}', [SoalKuisController::class, 'destroy']);

    // PBI-14: Riwayat & Statistik Hasil Kuis
    Route::get('/admin/hasil-kuis/statistik', [HasilKuisController::class, 'statistik']);
    Route::patch('/admin/hasil-kuis/{hasilKuis}', [HasilKuisController::class, 'update']);
    Route::delete('/admin/hasil-kuis', [HasilKuisController::class, 'destroyBefore']);

    // PBI-07: Manajemen Akun Konselor dan Staf Mitra
    Route::middleware('permission:accounts.manage')->group(function () {
        Route::get('/v1/counselors', [CounselorController::class, 'index']);
        Route::post('/v1/counselors', [CounselorController::class, 'store']);
        Route::get('/v1/counselors/{id}', [CounselorController::class, 'show']);
        Route::put('/v1/counselors/{id}', [CounselorController::class, 'update']);
        Route::delete('/v1/counselors/{id}', [CounselorController::class, 'destroy']);
        Route::patch('/v1/counselors/{id}/availability', [CounselorController::class, 'updateAvailability']);
    });

    // PBI-08: Manajemen Role dan Hak Akses
    Route::middleware('permission:roles.manage')->group(function () {
        Route::get('/v1/roles', [RoleController::class, 'index']);
        Route::put('/v1/roles/{id}/permissions', [RoleController::class, 'updatePermissions']);
    });

    // PBI-09: Riwayat Aktivitas
    Route::middleware('permission:activity_logs.view')->group(function () {
        Route::get('/v1/activity-logs', [ActivityLogController::class, 'index']);
    });

    // PBI-22: CRUD Program Duta / Peer Supporter
    Route::middleware('permission:accounts.manage')->group(function () {
        Route::get('/v1/peer-supporters', [PeerSupporterController::class, 'index']);
        Route::get('/v1/peer-supporters/{id}', [PeerSupporterController::class, 'show']);
        Route::put('/v1/peer-supporters/{id}', [PeerSupporterController::class, 'update']);
        Route::patch('/v1/peer-supporters/{id}/status', [PeerSupporterController::class, 'updateStatus']);
        Route::delete('/v1/peer-supporters/{id}', [PeerSupporterController::class, 'destroy']);
    });

});

// Admin FAQ Management
Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    Route::get('/faqs', [FaqController::class, 'index']);
    Route::post('/faqs', [FaqController::class, 'store']);
    Route::get('/faqs/{faq}', [FaqController::class, 'show']);
    Route::put('/faqs/{faq}', [FaqController::class, 'update']);
    Route::delete('/faqs/{faq}', [FaqController::class, 'destroy']);
});