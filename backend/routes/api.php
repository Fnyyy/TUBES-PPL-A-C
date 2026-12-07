<?php

use App\Http\Controllers\Api\AnnouncementController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\ArticleController;
use App\Http\Controllers\Api\EmergencyContactController;
use App\Http\Controllers\Api\HasilKuisController;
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

// Protected routes (staff only)
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/dashboard/reports', [ReportController::class, 'index']);
    Route::put('/reports/{report}/status', [ReportController::class, 'updateStatus']);
    Route::post('/reports/{report}/respond', [ReportController::class, 'respond']);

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
