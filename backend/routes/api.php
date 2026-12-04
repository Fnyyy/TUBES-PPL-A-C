<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\ArticleController;
use App\Http\Controllers\Api\MoodController; // [PBI-16 CREATE]
use Illuminate\Support\Facades\Route;

// Public routes
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/articles', [ArticleController::class, 'index']);
Route::post('/reports', [ReportController::class, 'store']);
Route::get('/reports/track/{code}', [ReportController::class, 'track']);
Route::post('/login', [AuthController::class, 'login']);

// [PBI-16 CREATE] Public mood routes
Route::get('/mood-options', [MoodController::class, 'publicIndex']);   // Ambil opsi aktif untuk beranda
Route::post('/mood-logs', [MoodController::class, 'log']);             // Log anonim setiap klik mood siswa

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
});
