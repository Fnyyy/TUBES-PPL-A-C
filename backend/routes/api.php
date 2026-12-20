<?php

use App\Http\Controllers\Api\SafetyPlanController;
use App\Http\Controllers\Api\ActivityLogController;
use App\Http\Controllers\Api\AnnouncementController;
use App\Http\Controllers\Api\ArticleController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CounselingBookingController; // [PBI-18]
use App\Http\Controllers\Api\CounselingNoteController; // [PBI-17]
use App\Http\Controllers\Api\CounselorController;
use App\Http\Controllers\Api\EmergencyContactController;
use App\Http\Controllers\Api\FaqController;
use App\Http\Controllers\Api\HasilKuisController;
use App\Http\Controllers\Api\InstitutionController;
use App\Http\Controllers\Api\MoodController;
use App\Http\Controllers\Api\PeerSupporterController;
use App\Http\Controllers\Api\RekomendasiKuisController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\SeverityLevelController;
use App\Http\Controllers\Api\SoalKuisController;
use App\Http\Controllers\Api\StaticPageController;
use App\Http\Controllers\Api\TagController;
use App\Http\Controllers\Api\TestimonialController;
use App\Http\Middleware\SetTestimonialDatabaseTimezone;
use Illuminate\Support\Facades\Route;

// ==========================================
// PUBLIC ROUTES
// ==========================================

Route::get('/categories', [CategoryController::class, 'index']); // [PBI-04 PUBLIC]
Route::get('/severity-levels', [SeverityLevelController::class, 'publicIndex']); // [PBI-05 PUBLIC]
Route::get('/articles', [ArticleController::class, 'index']);
Route::get('/articles/{article}', [ArticleController::class, 'show'])->whereNumber('article');

// Throttle membatasi spam laporan dan penebakan kode tiket 6 karakter.
Route::post('/reports', [ReportController::class, 'store'])->middleware('throttle:20,1');
Route::get('/reports/track/{code}', [ReportController::class, 'track'])->middleware('throttle:30,1');

Route::get('/institutions', [InstitutionController::class, 'publicIndex']); // PBI-01
Route::post('/login', [AuthController::class, 'login']);
Route::get('/emergency-contacts', [EmergencyContactController::class, 'index']);
Route::get('/announcements/active', [AnnouncementController::class, 'active']);

Route::get('/testimonials', [TestimonialController::class, 'publicIndex'])
    ->middleware(SetTestimonialDatabaseTimezone::class);

Route::get('/pages', [StaticPageController::class, 'publicIndex']);
Route::get('/pages/{slug}/image', [StaticPageController::class, 'imageBySlug']);
Route::get('/pages/{slug}', [StaticPageController::class, 'showBySlug']);

Route::get('/kuis/soal', [SoalKuisController::class, 'publicIndex']);
Route::post('/kuis/submit', [HasilKuisController::class, 'submit']);
Route::get('/rekomendasi-kuis', [RekomendasiKuisController::class, 'publicByHasil']);

Route::get('/tags', [TagController::class, 'publicIndex']);
Route::get('/faqs', [FaqController::class, 'publicIndex']);

// [PBI-16 CREATE] Public mood routes
Route::get('/mood-options', [MoodController::class, 'publicIndex']);
Route::post('/mood-logs', [MoodController::class, 'log']);

// [PBI-18 CRU] Public counseling booking routes
Route::get('/counselors', [CounselingBookingController::class, 'counselors']);
Route::post('/bookings', [CounselingBookingController::class, 'store']);
Route::get('/bookings', [CounselingBookingController::class, 'publicList']);
Route::get('/bookings/{identifier}', [CounselingBookingController::class, 'show']);
Route::put('/bookings/{identifier}/cancel', [CounselingBookingController::class, 'cancel']);

// PBI-22: Pendaftaran Peer Supporter
Route::post('/v1/peer-supporters', [PeerSupporterController::class, 'store']);

// ==========================================
// PBI-23 (KAN-20): CRUD SAFETY PLAN
// ==========================================

// Membuat rencana keamanan pribadi.
Route::post('/safety-plans', [SafetyPlanController::class, 'store'])
    ->middleware('throttle:5,1');

// Melihat rencana menggunakan kode akses rahasia.
Route::get('/safety-plans', [SafetyPlanController::class, 'show'])
    ->middleware('throttle:20,1');

// Memperbarui rencana keamanan pribadi.
Route::put('/safety-plans', [SafetyPlanController::class, 'update'])
    ->middleware('throttle:10,1');

// Menghapus rencana keamanan pribadi.
Route::delete('/safety-plans', [SafetyPlanController::class, 'destroy'])
    ->middleware('throttle:5,1');

// ==========================================
// PROTECTED ROUTES
// ==========================================

Route::middleware('auth:sanctum')->group(function () {

    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // PBI-08: Hak akses laporan
    Route::get('/dashboard/reports', [ReportController::class, 'index'])
        ->middleware('permission:reports.public.view,reports.school.view');

    // PBI-01: Ringkasan statistik laporan
    Route::get('/dashboard/reports/summary', [ReportController::class, 'summary'])
        ->middleware('permission:reports.public.view,reports.school.view');

    // PBI-01: Ekspor CSV laporan
    Route::get('/dashboard/reports/export', [ReportController::class, 'export'])
        ->middleware('permission:reports.public.view,reports.school.view');

    // PBI-03: Detail laporan
    Route::get('/reports/{report}', [ReportController::class, 'show'])
        ->whereNumber('report')
        ->middleware('permission:reports.public.view,reports.school.view');

    // PBI-02: Lihat bukti laporan
    Route::get('/reports/{report}/evidence', [ReportController::class, 'evidence'])
        ->whereNumber('report')
        ->middleware('permission:reports.public.view,reports.school.view');

    Route::put('/reports/{report}/status', [ReportController::class, 'updateStatus'])
        ->whereNumber('report')
        ->middleware('permission:reports.public.manage,reports.school.manage');

    Route::post('/reports/{report}/respond', [ReportController::class, 'respond'])
        ->whereNumber('report')
        ->middleware('permission:reports.public.manage,reports.school.manage');

    // PBI-20: CRUD Testimoni / Cerita Keberhasilan
    Route::middleware(SetTestimonialDatabaseTimezone::class)->group(function () {
        Route::get('/staff/testimonials', [TestimonialController::class, 'index']);
        Route::post('/staff/testimonials', [TestimonialController::class, 'store']);
        Route::put('/staff/testimonials/{id}', [TestimonialController::class, 'update'])->whereNumber('id');
        Route::delete('/staff/testimonials/trash', [TestimonialController::class, 'emptyTrash']);
        Route::delete('/staff/testimonials/{id}', [TestimonialController::class, 'destroy'])->whereNumber('id');
        Route::delete('/staff/testimonials/{id}/permanent', [TestimonialController::class, 'forceDestroy'])->whereNumber('id');
        Route::post('/staff/testimonials/{id}/restore', [TestimonialController::class, 'restore'])->whereNumber('id');
    });

    // [PBI-16 CRUD] Admin: Kelola Opsi Mood & Statistik
    Route::get('/admin/mood-options', [MoodController::class, 'index']);
    Route::post('/admin/mood-options', [MoodController::class, 'store']);
    Route::put('/admin/mood-options/{moodOption}', [MoodController::class, 'update']);
    Route::delete('/admin/mood-options/{moodOption}', [MoodController::class, 'destroy']);
    Route::get('/admin/mood-stats', [MoodController::class, 'stats']);

    // [PBI-17 CRU] Catatan / Rekam Hasil Konseling
    Route::get('/counseling-notes', [CounselingNoteController::class, 'index']);
    Route::post('/counseling-notes', [CounselingNoteController::class, 'store']);
    Route::get('/counseling-notes/{counselingNote}', [CounselingNoteController::class, 'show']);
    Route::post('/counseling-notes/{counselingNote}/addendum', [CounselingNoteController::class, 'addendum']);

    // [PBI-18 READ & UPDATE] Staff: Booking Konseling
    Route::get('/admin/bookings', [CounselingBookingController::class, 'index']);
    Route::put('/admin/bookings/{counselingBooking}', [CounselingBookingController::class, 'update']);

    // CRUD soal kuis (PBI-13)
    Route::get('/admin/soal-kuis', [SoalKuisController::class, 'index']);
    Route::post('/admin/soal-kuis', [SoalKuisController::class, 'store']);
    Route::patch('/admin/soal-kuis/{soalKuis}', [SoalKuisController::class, 'update']);
    Route::delete('/admin/soal-kuis/{soalKuis}', [SoalKuisController::class, 'destroy']);

    // Riwayat & Statistik Hasil Kuis (PBI-14)
    Route::get('/admin/hasil-kuis/statistik', [HasilKuisController::class, 'statistik']);
    Route::patch('/admin/hasil-kuis/{hasilKuis}', [HasilKuisController::class, 'update']);
    Route::delete('/admin/hasil-kuis', [HasilKuisController::class, 'destroyBefore']);

    // CRUD Pesan Rekomendasi Hasil Kuis (PBI-15)
    Route::get('/admin/rekomendasi-kuis', [RekomendasiKuisController::class, 'index']);
    Route::post('/admin/rekomendasi-kuis', [RekomendasiKuisController::class, 'store']);
    Route::get('/admin/rekomendasi-kuis/{rekomendasiKuis}', [RekomendasiKuisController::class, 'show']);
    Route::patch('/admin/rekomendasi-kuis/{rekomendasiKuis}', [RekomendasiKuisController::class, 'update']);
    Route::delete('/admin/rekomendasi-kuis/{rekomendasiKuis}', [RekomendasiKuisController::class, 'destroy']);

    // CRUD Kelola Tag Kategori Artikel & FAQ
    Route::get('/admin/tags', [TagController::class, 'index']);
    Route::post('/admin/tags', [TagController::class, 'store']);
    Route::get('/admin/tags/{tag}', [TagController::class, 'show']);
    Route::patch('/admin/tags/{tag}', [TagController::class, 'update']);
    Route::delete('/admin/tags/{tag}', [TagController::class, 'destroy']);

    // PBI-07: Manajemen Akun Konselor dan Staf Mitra
    Route::middleware('permission:accounts.manage')->group(function () {
        Route::get('/v1/counselors', [CounselorController::class, 'index']);
        Route::post('/v1/counselors', [CounselorController::class, 'store']);
        Route::get('/v1/counselors/{id}', [CounselorController::class, 'show']);
        Route::put('/v1/counselors/{id}', [CounselorController::class, 'update']);
        Route::delete('/v1/counselors/{id}', [CounselorController::class, 'destroy']);
        Route::patch('/v1/counselors/{id}/availability', [CounselorController::class, 'updateAvailability']);
    });

    // PBI-01: Manajemen Institusi Mitra
    Route::middleware('permission:institutions.manage')->group(function () {
        Route::get('/v1/institutions', [InstitutionController::class, 'index']);
        Route::post('/v1/institutions', [InstitutionController::class, 'store']);
        Route::put('/v1/institutions/{id}', [InstitutionController::class, 'update']);
        Route::patch('/v1/institutions/{id}/deactivate', [InstitutionController::class, 'deactivate']);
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

// ==========================================
// ADMIN ARTICLE MANAGEMENT
// ==========================================

Route::middleware(['auth:sanctum', 'admin'])->group(function () {
    Route::post('/articles', [ArticleController::class, 'store']);
    Route::put('/articles/{article}', [ArticleController::class, 'update']);
    Route::delete('/articles/{article}', [ArticleController::class, 'destroy']);
});

// ==========================================
// ADMIN ANNOUNCEMENT & MASTER DATA MANAGEMENT
// ==========================================

Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    Route::get('/announcements', [AnnouncementController::class, 'index']);
    Route::post('/announcements', [AnnouncementController::class, 'store']);
    Route::put('/announcements/{id}', [AnnouncementController::class, 'update']);
    Route::delete('/announcements/{id}', [AnnouncementController::class, 'destroy']);
    Route::post('/announcements/{id}/restore', [AnnouncementController::class, 'restore']);
    Route::delete('/announcements/{id}/permanent', [AnnouncementController::class, 'forceDestroy']);

    // PBI-04 (KAN-21): Kategori
    Route::apiResource('categories', CategoryController::class);
    Route::patch('/categories/{category}/toggle-status', [CategoryController::class, 'toggleStatus']);

    // PBI-05 (KAN-22): Tingkat Keparahan
    Route::apiResource('severity-levels', SeverityLevelController::class);
    Route::patch('/severity-levels/{severityLevel}/toggle-status', [SeverityLevelController::class, 'toggleStatus']);
    Route::post('/severity-levels/reorder', [SeverityLevelController::class, 'reorder']);

    // PBI-06 (KAN-23): Kontak Darurat
    Route::apiResource('emergency-contacts', EmergencyContactController::class);
    Route::patch('/emergency-contacts/{emergencyContact}/toggle-status', [EmergencyContactController::class, 'toggleStatus']);

    // PBI-21: CRUD Konten Statis
    Route::get('/pages', [StaticPageController::class, 'index']);
    Route::post('/pages', [StaticPageController::class, 'store']);
    Route::get('/pages/{id}/revisions', [StaticPageController::class, 'revisions'])->whereNumber('id');
    Route::post('/pages/{id}/revisions/{revisionId}/restore', [StaticPageController::class, 'restoreRevision'])->whereNumber('id')->whereNumber('revisionId');
    Route::get('/pages/{id}', [StaticPageController::class, 'show'])->whereNumber('id');
    Route::put('/pages/{id}', [StaticPageController::class, 'update'])->whereNumber('id');
    Route::delete('/pages/{id}', [StaticPageController::class, 'destroy'])->whereNumber('id');
    Route::post('/pages/{id}/restore', [StaticPageController::class, 'restore'])->whereNumber('id');
    Route::delete('/pages/{id}/permanent', [StaticPageController::class, 'forceDestroy'])->whereNumber('id');
});

// ==========================================
// ADMIN & STAFF FAQ MANAGEMENT
// ==========================================

Route::middleware('auth:sanctum')->prefix('admin')->group(function () {
    Route::get('/faqs', [FaqController::class, 'index']);
    Route::post('/faqs', [FaqController::class, 'store']);
    Route::get('/faqs/{faq}', [FaqController::class, 'show']);
    Route::put('/faqs/{faq}', [FaqController::class, 'update']);
    Route::delete('/faqs/{faq}', [FaqController::class, 'destroy']);
});
