<?php

use App\Http\Controllers\Api\ActivityLogController;
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\CounselorController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\ArticleController;
use App\Http\Controllers\Api\EmergencyContactController;
use Illuminate\Support\Facades\Route;

// Public routes
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/articles', [ArticleController::class, 'index']);
Route::post('/reports', [ReportController::class, 'store']);
Route::get('/reports/track/{code}', [ReportController::class, 'track']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/emergency-contacts', [EmergencyContactController::class, 'index']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {

    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // PBI-08: Hak akses laporan
    Route::get('/dashboard/reports', [ReportController::class, 'index'])
        ->middleware('permission:reports.public.view,reports.school.view');

    Route::put('/reports/{report}/status', [ReportController::class, 'updateStatus'])
        ->middleware('permission:reports.public.manage,reports.school.manage');

    Route::post('/reports/{report}/respond', [ReportController::class, 'respond'])
        ->middleware('permission:reports.public.manage,reports.school.manage');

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